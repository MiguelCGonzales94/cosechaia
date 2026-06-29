export function requireInternalKey(req, res, next) {
  if (req.path === '/health') return next()

  // Si no hay clave configurada, modo abierto (desarrollo local)
  if (!process.env.INTERNAL_API_KEY) return next()

  const key = req.headers['x-internal-key']
  if (!key || key !== process.env.INTERNAL_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing X-Internal-Key' })
  }
  next()
}
