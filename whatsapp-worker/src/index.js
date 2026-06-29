// ─── Filtro de noise de libsignal ────────────
// libsignal (dep transitiva de Baileys) hace console.log/error directo
// cuando falla a desencriptar mensajes entrantes viejos. Es 100% ruido —
// el bot puede seguir enviando sin problemas. Filtramos los patrones
// conocidos para no inundar la terminal y poder ver los logs útiles.
//
// IMPORTANTE: este bloque debe ir ANTES de cualquier import que pueda
// inicializar libsignal (es decir, antes de sessionManager).
const _consoleLog = console.log
const _consoleError = console.error
const NOISE_PATTERNS = [
  /Failed to decrypt message with any known session/,
  /Session error:\s*Error:\s*Bad MAC/,
  /Bad MAC Error/,
  /at Object\.verifyMAC/,
  /at SessionCipher\.doDecryptWhisperMessage/,
  /at SessionCipher\.decryptWithSessions/,
  /at async _asyncQueueExecutor/,
  /libsignal[\\/]src[\\/]/,
]
function esRuidoLibsignal(args) {
  for (const arg of args) {
    const s = typeof arg === 'string' ? arg
            : arg instanceof Error ? (arg.stack || arg.message || '')
            : ''
    if (NOISE_PATTERNS.some(p => p.test(s))) return true
  }
  return false
}
console.log = (...args) => { if (!esRuidoLibsignal(args)) _consoleLog(...args) }
console.error = (...args) => { if (!esRuidoLibsignal(args)) _consoleError(...args) }

import 'dotenv/config'
import express from 'express'
import { loadExistingSessions } from './sessionManager.js'
import { requireInternalKey } from './middleware/auth.js'
import sessionsRouter from './routes/sessions.js'
import messagesRouter from './routes/messages.js'

const PORT = process.env.PORT || 3001

if (!process.env.INTERNAL_API_KEY) {
  console.warn('[whatsapp-worker] AVISO: INTERNAL_API_KEY no configurada — usando modo sin autenticación')
}

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use(requireInternalKey)

// ─── Health check (sin auth) ─────────────────
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'whatsapp-worker', ts: new Date().toISOString() })
})

// ─── Rutas ───────────────────────────────────
app.use('/sessions', sessionsRouter)
app.use('/messages', messagesRouter)

// ─── 404 ─────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}` })
})

// ─── Error global ────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[whatsapp-worker] Error no manejado:', err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

// ─── Arranque ────────────────────────────────
const server = app.listen(PORT, async () => {
  console.log(`[whatsapp-worker] Escuchando en http://localhost:${PORT}`)

  const count = await loadExistingSessions()
  if (count > 0) {
    console.log(`[whatsapp-worker] ${count} sesión(es) restaurada(s) desde disco`)
  } else {
    console.log('[whatsapp-worker] Sin sesiones previas — esperando que FastAPI cree dispositivos')
  }
})

// ─── Apagado limpio ──────────────────────────
process.on('SIGTERM', () => {
  console.log('[whatsapp-worker] Apagando servidor...')
  server.close(() => {
    console.log('[whatsapp-worker] Servidor cerrado')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('[whatsapp-worker] Interrupción recibida — cerrando...')
  server.close(() => process.exit(0))
})
