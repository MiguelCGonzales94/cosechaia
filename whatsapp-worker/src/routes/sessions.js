import { Router } from 'express'
import {
  getAllSessions,
  getSession,
  getSessionInfo,
  createSession,
  getQR,
  logoutSession,
  deleteSession,
  reconnectSession,
} from '../sessionManager.js'

const router = Router()

// ─── GET /sessions ───────────────────────────
// Lista todas las sesiones registradas
router.get('/', (req, res) => {
  res.json({ sessions: getAllSessions() })
})

// ─── GET /sessions/:id ───────────────────────
// Estado de una sesión específica
router.get('/:id', (req, res) => {
  const info = getSessionInfo(req.params.id)
  if (!info) return res.status(404).json({ error: 'Sesión no encontrada' })
  res.json(info)
})

// ─── POST /sessions ──────────────────────────
// Crear nueva sesión / dispositivo WhatsApp
router.post('/', async (req, res) => {
  const { id, nombre, proposito } = req.body

  if (!id) {
    return res.status(400).json({ error: 'El campo "id" es obligatorio' })
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return res.status(400).json({ error: 'El id solo puede contener letras, números, _ y -' })
  }

  const existing = getSession(id)
  if (existing) {
    return res.status(409).json({
      error: 'Ya existe una sesión con ese id',
      session: getSessionInfo(id),
    })
  }

  try {
    const session = await createSession(id, { nombre, proposito })
    res.status(201).json(session)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─── GET /sessions/:id/qr ────────────────────
// Obtener QR actual como base64 data URL
// FastAPI lo va a hacer polling cada 3s hasta que estado pase a CONNECTED
router.get('/:id/qr', (req, res) => {
  const session = getSession(req.params.id)
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' })

  const qr = getQR(req.params.id)

  if (!qr) {
    const hint =
      session.estado === 'CONNECTED'
        ? 'La sesión ya está conectada'
        : session.estado === 'LOGGED_OUT'
        ? 'Sesión cerrada. Crea una nueva sesión.'
        : 'El QR se está generando, intenta en unos segundos'

    return res.status(404).json({
      error: 'QR no disponible',
      estado: session.estado,
      hint,
    })
  }

  res.json({
    qr,          // "data:image/png;base64,..."
    estado: session.estado,
  })
})

// ─── POST /sessions/:id/reconnect ────────────
// Re-emparejar: limpia credenciales viejas y reconecta para generar QR nuevo.
// Útil cuando la sesión quedó LOGGED_OUT/atascada en "Generando QR...".
router.post('/:id/reconnect', async (req, res) => {
  try {
    const session = await reconnectSession(req.params.id)
    res.json({ ok: true, mensaje: 'Reconexión iniciada, generando QR nuevo', session })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─── DELETE /sessions/:id/logout ─────────────
// Cerrar sesión (logout) — mantiene el registro pero desconecta
router.delete('/:id/logout', async (req, res) => {
  const session = getSession(req.params.id)
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' })

  try {
    await logoutSession(req.params.id)
    res.json({ ok: true, mensaje: 'Sesión cerrada correctamente' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─── DELETE /sessions/:id ────────────────────
// Eliminar sesión completamente (logout + borrar archivos)
router.delete('/:id', async (req, res) => {
  const session = getSession(req.params.id)
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' })

  try {
    await deleteSession(req.params.id)
    res.json({ ok: true, mensaje: 'Sesión eliminada correctamente' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
