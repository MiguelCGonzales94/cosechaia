// Cliente HTTP para la API de CosechaIA.
// En desarrollo, Vite hace proxy de /api → http://localhost:8000 (ver vite.config.js).
const BASE = import.meta.env.VITE_API_URL || ''

async function get(path) {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`Error ${res.status} en ${path}`)
  return res.json()
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Error ${res.status} en ${path}`)
  return res.json()
}

async function del(path) {
  const res = await fetch(`${BASE}${path}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`Error ${res.status} en ${path}`)
  return res.status === 204 ? null : res.json()
}

export const api = {
  resumen: () => get('/api/v1/resumen'),
  departamentos: () => get('/api/v1/departamentos'),
  features: () => get('/api/v1/features'),
  predecir: (perfil) => post('/api/v1/predecir', perfil),
  estacional: (ccdd) => get(`/api/v1/estacional/${ccdd}`),
  cultivos: () => get('/api/v1/cultivos'),
  recojoClimatico: (ccdd) => get(`/api/v1/recojo-climatico/${ccdd}`),
  siebraCosecha: (ccdd) => get(`/api/v1/siembra-cosecha/${ccdd}`),
  alertasMensuales: (ccdd, cultivoId) => get(`/api/v1/alertas-mensuales/${ccdd}?cultivo_id=${cultivoId}`),
  perfilTipico: (ccdd) => get(`/api/v1/perfil-tipico/${ccdd}`),
  alertasClima: () => get('/api/v1/alertas-clima'),
  enaComparativa: () => get('/api/v1/ena-comparativa'),
  datosAbiertos: () => get('/api/v1/datos-abiertos'),

  // Dispositivo emisor (WhatsApp)
  dispositivoEstado: () => get('/api/v1/dispositivo'),
  dispositivoConectar: () => post('/api/v1/dispositivo/conectar'),
  dispositivoQR: () => get('/api/v1/dispositivo/qr'),
  dispositivoReconectar: () => post('/api/v1/dispositivo/reconectar'),

  // Suscriptores
  suscriptores: () => get('/api/v1/suscriptores'),
  crearSuscriptor: (s) => post('/api/v1/suscriptores', s),
  actualizarSuscriptor: (id, s) => fetch(`${BASE}/api/v1/suscriptores/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) }).then(r => r.json()),
  eliminarSuscriptor: (id) => del(`/api/v1/suscriptores/${id}`),

  // Alertas
  evaluarAlertas: (simular = false) => post(`/api/v1/alertas/evaluar?solo_simular=${simular}`),
  alertarSuscriptor: (id, simular = false) => post(`/api/v1/alertas/evaluar/${id}?solo_simular=${simular}`),
  historialAlertas: () => get('/api/v1/alertas'),
}
