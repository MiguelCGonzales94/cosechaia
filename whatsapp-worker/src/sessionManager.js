import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestWaWebVersion,
} from '@whiskeysockets/baileys'
import QRCode from 'qrcode'
import pino from 'pino'
import { existsSync, mkdirSync, readdirSync, rmSync } from 'fs'
import { resolve, join } from 'path'

const SESSIONS_DIR = resolve(process.env.SESSIONS_DIR || './sessions')

// Baileys internal logger silenciado — sus logs son muy verbosos
const baileysLogger = pino({ level: 'silent' })

// Map<sessionId, sessionObject> — estado en memoria
const sessions = new Map()

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function sessionDir(id) {
  return join(SESSIONS_DIR, id)
}

function serialize(s) {
  return {
    id: s.id,
    nombre: s.nombre,
    proposito: s.proposito,
    estado: s.estado,
    numero: s.numero,
    created_at: s.created_at,
    connected_at: s.connected_at,
    has_qr: !!s.qr,
  }
}

function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
}

// Borra los archivos de credenciales de una sesión (pero conserva el directorio).
// Necesario tras un logout: con las creds muertas Baileys no genera QR nuevo.
function clearAuthFiles(id) {
  const dir = sessionDir(id)
  if (!existsSync(dir)) return
  for (const f of readdirSync(dir)) {
    try { rmSync(join(dir, f), { recursive: true, force: true }) } catch (_) {}
  }
}

// ─────────────────────────────────────────────
// Consulta pública de sesiones
// ─────────────────────────────────────────────

export function getAllSessions() {
  return Array.from(sessions.values()).map(serialize)
}

export function getSession(id) {
  return sessions.get(id) || null
}

export function getSessionInfo(id) {
  const s = sessions.get(id)
  return s ? serialize(s) : null
}

export function getQR(id) {
  return sessions.get(id)?.qr || null
}

// ─────────────────────────────────────────────
// Conexión interna con Baileys
// ─────────────────────────────────────────────

async function connect(id) {
  const session = sessions.get(id)
  if (!session) return

  try {
    const { state, saveCreds } = await useMultiFileAuthState(sessionDir(id))
    const { version } = await fetchLatestWaWebVersion()

    const sock = makeWASocket({
      version,
      logger: baileysLogger,
      auth: state,
      printQRInTerminal: false,
      browser: ['Ubuntu', 'Chrome', '22.04.4'],
      connectTimeoutMs: 60_000,
      defaultQueryTimeoutMs: 60_000,
      keepAliveIntervalMs: 25_000,
      markOnlineOnConnect: false,
    })

    session.sock = sock

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update

      if (qr) {
        try {
          session.qr = await QRCode.toDataURL(qr)
          session.estado = 'WAITING_QR'
          console.log(`[${id}] QR generado — esperando escaneo`)
        } catch (_) {}
      }

      if (connection === 'connecting') {
        session.estado = 'CONNECTING'
        console.log(`[${id}] Conectando...`)
      }

      if (connection === 'open') {
        session.estado = 'CONNECTED'
        session.qr = null
        session.connected_at = new Date().toISOString()
        session.reconnect_attempts = 0
        // Extraer número limpio: "519XXXXXXXX:XX@s.whatsapp.net" → "519XXXXXXXX"
        const rawId = sock.user?.id || ''
        session.numero = rawId.split(':')[0].split('@')[0] || null
        console.log(`[${id}] Conectado como ${session.numero}`)
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode
        const loggedOut = code === DisconnectReason.loggedOut

        if (loggedOut) {
          // La sesión fue desvinculada (logout). Las credenciales quedan muertas:
          // hay que borrarlas y reconectar para que Baileys emita un QR NUEVO,
          // si no el dispositivo queda atascado en "Generando QR...".
          console.log(`[${id}] Sesión cerrada por logout — limpiando credenciales y regenerando QR`)
          session.sock = null
          session.qr = null
          session.numero = null
          clearAuthFiles(id)
          session.estado = 'STARTING'
          session.reconnect_attempts = 0
          setTimeout(() => {
            if (sessions.has(id)) connect(id)
          }, 1500)
        } else {
          console.log(`[${id}] Desconectado (código ${code}), reconectando...`)
          session.estado = 'DISCONNECTED'
          session.reconnect_attempts = (session.reconnect_attempts || 0) + 1
          // Backoff exponencial: 3s → 6s → 12s → máx 30s
          const delay = Math.min(3000 * 2 ** (session.reconnect_attempts - 1), 30_000)
          setTimeout(() => {
            if (sessions.has(id)) connect(id)
          }, delay)
        }
      }
    })

    sock.ev.on('creds.update', saveCreds)

  } catch (err) {
    console.error(`[${id}] Error al conectar:`, err.message)
    session.estado = 'DISCONNECTED'
    setTimeout(() => {
      if (sessions.has(id)) connect(id)
    }, 5_000)
  }
}

// ─────────────────────────────────────────────
// API pública
// ─────────────────────────────────────────────

export async function createSession(id, { nombre, proposito } = {}) {
  if (sessions.has(id)) {
    throw new Error(`La sesión "${id}" ya existe`)
  }

  ensureDir(SESSIONS_DIR)
  ensureDir(sessionDir(id))

  const session = {
    id,
    nombre: nombre || id,
    proposito: proposito || 'general',
    sock: null,
    estado: 'STARTING',
    qr: null,
    numero: null,
    created_at: new Date().toISOString(),
    connected_at: null,
    reconnect_attempts: 0,
  }

  sessions.set(id, session)
  await connect(id)
  return serialize(session)
}

export async function sendTextMessage(id, phone, message) {
  const session = sessions.get(id)
  if (!session) throw new Error('Sesión no encontrada')
  if (session.estado !== 'CONNECTED') {
    throw new Error(`Sesión no está conectada (estado actual: ${session.estado})`)
  }

  // Limpiar número: quitar +, espacios, guiones, paréntesis
  const normalized = phone.replace(/[\s+\-()]/g, '')
  if (!/^\d{7,15}$/.test(normalized)) {
    throw new Error('Número de teléfono inválido')
  }

  const jid = `${normalized}@s.whatsapp.net`
  const result = await session.sock.sendMessage(jid, { text: message })
  return { message_id: result?.key?.id || null, jid }
}

// Re-emparejar un dispositivo: limpia credenciales viejas y reconecta para
// generar un QR nuevo. Sirve cuando la sesión quedó LOGGED_OUT/atascada.
export async function reconnectSession(id) {
  let session = sessions.get(id)
  if (!session) {
    ensureDir(sessionDir(id))
    session = {
      id, nombre: id, proposito: 'general', sock: null,
      estado: 'STARTING', qr: null, numero: null,
      created_at: new Date().toISOString(), connected_at: null, reconnect_attempts: 0,
    }
    sessions.set(id, session)
  } else if (session.sock) {
    // Quitar listeners del socket viejo para que su 'close' no dispare reconexión
    try { session.sock.ev.removeAllListeners('connection.update') } catch (_) {}
    try { session.sock.end() } catch (_) {}
    session.sock = null
  }

  clearAuthFiles(id)
  session.qr = null
  session.numero = null
  session.estado = 'STARTING'
  session.reconnect_attempts = 0
  await connect(id)
  return serialize(session)
}

export async function logoutSession(id) {
  const session = sessions.get(id)
  if (!session) throw new Error('Sesión no encontrada')

  if (session.sock) {
    try {
      await session.sock.logout()
    } catch (_) {
      try { session.sock.end() } catch (_) {}
    }
    session.sock = null
  }

  session.estado = 'LOGGED_OUT'
  session.qr = null
}

export async function deleteSession(id) {
  // Cerrar sesión primero (sin lanzar error si ya estaba cerrada)
  await logoutSession(id).catch(() => {})
  sessions.delete(id)

  const dir = sessionDir(id)
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true })
  }
}

// ─────────────────────────────────────────────
// Restauración al arrancar el servidor
// ─────────────────────────────────────────────

export async function loadExistingSessions() {
  if (!existsSync(SESSIONS_DIR)) return 0

  const dirs = readdirSync(SESSIONS_DIR, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)

  let count = 0
  for (const id of dirs) {
    const credsFile = join(SESSIONS_DIR, id, 'creds.json')
    if (!existsSync(credsFile)) continue

    const session = {
      id,
      nombre: id,
      proposito: 'general',
      sock: null,
      estado: 'STARTING',
      qr: null,
      numero: null,
      created_at: new Date().toISOString(),
      connected_at: null,
      reconnect_attempts: 0,
    }
    sessions.set(id, session)
    // Conectar en background — no bloquear el arranque del servidor
    connect(id).catch(err => console.error(`[${id}] Error al restaurar sesión:`, err.message))
    count++
  }

  return count
}
