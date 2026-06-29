import { Router } from 'express'
import { sendTextMessage } from '../sessionManager.js'

const router = Router()

// ─── POST /messages/send ─────────────────────
// Enviar mensaje de texto desde una sesión activa
//
// Body: { session_id, phone, message }
//   session_id : id de la sesión creada (ej. "soporte", "alertas")
//   phone      : número destino con código de país (ej. "51987654321")
//   message    : texto plano, máx 4096 caracteres
router.post('/send', async (req, res) => {
  const { session_id, phone, message } = req.body

  if (!session_id) return res.status(400).json({ error: 'session_id es obligatorio' })
  if (!phone)      return res.status(400).json({ error: 'phone es obligatorio' })
  if (!message)    return res.status(400).json({ error: 'message es obligatorio' })

  if (typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'El mensaje no puede estar vacío' })
  }
  if (message.length > 4096) {
    return res.status(400).json({ error: 'El mensaje supera el límite de 4096 caracteres' })
  }

  try {
    const result = await sendTextMessage(session_id, phone, message.trim())
    res.json({ ok: true, ...result })
  } catch (err) {
    // Distinguir errores de negocio (sesión no conectada) de errores inesperados
    const isBusinessError = err.message.includes('no está conectada') || err.message.includes('no encontrada')
    res.status(isBusinessError ? 400 : 500).json({ error: err.message })
  }
})

export default router
