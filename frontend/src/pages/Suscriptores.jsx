import { useEffect, useState } from 'react'
import { api } from '../api/client.js'

const INICIAL = { nombre: '', telefono: '', departamento_ccdd: '', cultivos: [] }

const CULTIVOS_LISTA = [
  { id: 'papa_nativa',   nombre: 'Papa nativa',        icono: '🥔' },
  { id: 'papa_blanca',   nombre: 'Papa blanca',        icono: '🥔' },
  { id: 'quinua',        nombre: 'Quinua',             icono: '🌾' },
  { id: 'trigo',         nombre: 'Trigo',              icono: '🌾' },
  { id: 'cebada',        nombre: 'Cebada grano',       icono: '🌾' },
  { id: 'haba',          nombre: 'Haba grano seco',    icono: '🫘' },
  { id: 'avena',         nombre: 'Avena forrajera',    icono: '🌾' },
  { id: 'alfalfa',       nombre: 'Alfalfa',            icono: '🌿' },
  { id: 'rye_grass',     nombre: 'Rye grass',          icono: '🌿' },
  { id: 'maiz_amilaceo', nombre: 'Maíz amiláceo',      icono: '🌽' },
  { id: 'maiz_choclo',   nombre: 'Maíz choclo',        icono: '🌽' },
  { id: 'maiz_amarillo', nombre: 'Maíz amarillo duro', icono: '🌽' },
  { id: 'arroz',         nombre: 'Arroz cáscara',      icono: '🍚' },
  { id: 'yuca',          nombre: 'Yuca',               icono: '🪴' },
  { id: 'platano',       nombre: 'Plátano',            icono: '🍌' },
  { id: 'cafe',          nombre: 'Café pergamino',     icono: '☕' },
  { id: 'cacao',         nombre: 'Cacao',              icono: '🍫' },
  { id: 'mango',         nombre: 'Mango',              icono: '🥭' },
  { id: 'palto',         nombre: 'Palto (palta)',      icono: '🥑' },
  { id: 'naranjo',       nombre: 'Naranja',            icono: '🍊' },
]

// Estado posible en la cola: 'pendiente' | 'enviando' | 'enviado' | 'fallido' | 'sin_alerta'
const COLA_ICONO = {
  pendiente:   { ico: '⏳', color: 'text-gray-400',  bg: 'bg-gray-50',   txt: 'En cola' },
  enviando:    { ico: '📤', color: 'text-blue-600',   bg: 'bg-blue-50',   txt: 'Enviando…' },
  enviado:     { ico: '✅', color: 'text-green-600',  bg: 'bg-green-50',  txt: 'Enviado' },
  fallido:     { ico: '❌', color: 'text-red-600',    bg: 'bg-red-50',    txt: 'Falló' },
  sin_alerta:  { ico: '💤', color: 'text-gray-400',   bg: 'bg-gray-50',   txt: 'Sin alerta activa' },
}

export default function Suscriptores() {
  const [lista, setLista]         = useState([])
  const [departamentos, setDepts] = useState([])
  const [form, setForm]           = useState(INICIAL)
  const [error, setError]         = useState(null)
  const [exito, setExito]         = useState(null)
  // cola: { [id]: 'pendiente' | 'enviando' | 'enviado' | 'fallido' | 'sin_alerta' }
  const [cola, setCola]           = useState({})
  const [procesandoTodos, setProcesandoTodos] = useState(false)
  const [editando, setEditando]   = useState(null)   // suscriptor siendo editado
  const [confirmElim, setConfirmElim] = useState(null) // id a eliminar

  const cargar = () => api.suscriptores().then(setLista).catch(e => setError(e.message))

  useEffect(() => {
    cargar()
    api.departamentos()
      .then(d => setDepts(d.map(x => ({ ccdd: x.ccdd, nombre: x.departamento }))
                           .sort((a, b) => a.nombre.localeCompare(b.nombre))))
      .catch(() => {})
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleCultivo = (nombre) => setForm(f => ({
    ...f,
    cultivos: f.cultivos.includes(nombre)
      ? f.cultivos.filter(c => c !== nombre)
      : [...f.cultivos, nombre]
  }))

  const guardar = async (e) => {
    e.preventDefault()
    setError(null); setExito(null)
    const dep = departamentos.find(d => String(d.ccdd) === String(form.departamento_ccdd))
    if (!dep) { setError('Selecciona un departamento'); return }
    if (form.cultivos.length === 0) { setError('Selecciona al menos un cultivo'); return }
    try {
      await api.crearSuscriptor({
        nombre: form.nombre, telefono: form.telefono,
        departamento_ccdd: Number(form.departamento_ccdd),
        departamento: dep.nombre, cultivos: form.cultivos,
      })
      setForm(INICIAL)
      setExito('Suscriptor agregado correctamente')
      cargar()
    } catch (err) { setError(err.message) }
  }

  const eliminar = async (id) => {
    await api.eliminarSuscriptor(id).catch(() => {})
    setConfirmElim(null)
    cargar()
  }

  const guardarEdicion = async (datos) => {
    const dep = departamentos.find(d => String(d.ccdd) === String(datos.departamento_ccdd))
    if (!dep) return
    await api.actualizarSuscriptor(editando.id, {
      nombre: datos.nombre,
      telefono: datos.telefono,
      departamento_ccdd: Number(datos.departamento_ccdd),
      departamento: dep.nombre,
      cultivos: datos.cultivos,
    })
    setEditando(null)
    cargar()
  }

  // Enviar alerta a un suscriptor específico
  const enviarUno = async (s) => {
    setCola(c => ({ ...c, [s.id]: 'enviando' }))
    try {
      const res = await api.alertarSuscriptor(s.id, false)
      const det = res.detalle?.[0]
      if (!det) {
        setCola(c => ({ ...c, [s.id]: 'sin_alerta' }))
      } else if (det.enviado) {
        setCola(c => ({ ...c, [s.id]: 'enviado' }))
      } else if (det.error) {
        setCola(c => ({ ...c, [s.id]: 'fallido' }))
      } else {
        setCola(c => ({ ...c, [s.id]: 'sin_alerta' }))
      }
    } catch {
      setCola(c => ({ ...c, [s.id]: 'fallido' }))
    }
  }

  // Enviar a todos en secuencia (cola)
  const enviarTodos = async () => {
    if (procesandoTodos) return
    setProcesandoTodos(true)
    // Poner todos en cola pendiente
    const estadoInicial = {}
    lista.forEach(s => { estadoInicial[s.id] = 'pendiente' })
    setCola(estadoInicial)

    for (const s of lista) {
      await enviarUno(s)
      await new Promise(r => setTimeout(r, 800)) // pequeña pausa entre envíos
    }
    setProcesandoTodos(false)
  }

  const limpiarCola = () => setCola({})
  const hayCola = Object.keys(cola).length > 0

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800">Suscriptores</h1>
          <p className="text-gray-500 text-sm">Registra productores para enviarles alertas climáticas por WhatsApp.</p>
        </div>
        {lista.length > 0 && (
          <div className="flex gap-2">
            {hayCola && (
              <button onClick={limpiarCola} disabled={procesandoTodos}
                className="border border-gray-300 text-gray-500 text-sm font-semibold px-4 py-2 rounded-xl transition hover:bg-gray-50 disabled:opacity-40">
                Limpiar cola
              </button>
            )}
            <button onClick={enviarTodos} disabled={procesandoTodos}
              className="bg-cosecha-600 hover:bg-cosecha-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition disabled:opacity-50">
              {procesandoTodos ? '📤 Enviando en cola…' : '📲 Enviar a todos'}
            </button>
          </div>
        )}
      </header>

      {error && <p className="card border-amber-200 bg-amber-50 text-amber-800 p-3 text-sm">⚠️ {error}</p>}
      {exito && <p className="card border-green-200 bg-green-50 text-green-700 p-3 text-sm">✅ {exito}</p>}

      {/* Resumen de cola */}
      {hayCola && (() => {
        const estados = Object.values(cola)
        const enviados   = estados.filter(e => e === 'enviado').length
        const fallidos   = estados.filter(e => e === 'fallido').length
        const enviando   = estados.filter(e => e === 'enviando').length
        const pendientes = estados.filter(e => e === 'pendiente').length
        return (
          <div className="card p-4 border-blue-200 bg-blue-50">
            <p className="text-sm font-semibold text-blue-800 mb-2">📋 Cola de envío</p>
            <div className="flex gap-4 text-sm flex-wrap">
              {pendientes > 0 && <span className="text-gray-500">⏳ {pendientes} pendiente(s)</span>}
              {enviando   > 0 && <span className="text-blue-600 animate-pulse">📤 {enviando} enviando…</span>}
              {enviados   > 0 && <span className="text-green-600">✅ {enviados} enviado(s)</span>}
              {fallidos   > 0 && <span className="text-red-600">❌ {fallidos} fallido(s)</span>}
            </div>
          </div>
        )
      })()}

      <div className="grid lg:grid-cols-3 gap-6">

        {/* Formulario */}
        <form onSubmit={guardar} className="card p-5 space-y-4">
          <p className="seccion-titulo">Nuevo suscriptor</p>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Nombre</label>
            <input className="input" value={form.nombre} required
              onChange={e => set('nombre', e.target.value)} placeholder="Juan Quispe" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">📱 Teléfono (con código país)</label>
            <input className="input" value={form.telefono} required
              onChange={e => set('telefono', e.target.value)} placeholder="51987654321" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">📍 Departamento</label>
            <select className="input" value={form.departamento_ccdd} required
              onChange={e => set('departamento_ccdd', e.target.value)}>
              <option value="">— Selecciona —</option>
              {departamentos.map(d => <option key={d.ccdd} value={d.ccdd}>{d.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              🌱 ¿Qué va a sembrar?
              <span className="text-xs text-gray-400 ml-1">(puede elegir varios)</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
              {CULTIVOS_LISTA.map(c => {
                const sel = form.cultivos.includes(c.nombre)
                return (
                  <button key={c.id} type="button" onClick={() => toggleCultivo(c.nombre)}
                    className={`flex items-center gap-1.5 text-xs px-2.5 py-2 rounded-lg border text-left transition ${
                      sel ? 'border-cosecha-400 bg-cosecha-50 text-cosecha-700 font-semibold'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                    <span>{c.icono}</span>
                    <span className="truncate">{c.nombre}</span>
                    {sel && <span className="ml-auto text-cosecha-500">✓</span>}
                  </button>
                )
              })}
            </div>
            {form.cultivos.length > 0 && (
              <p className="text-xs text-cosecha-600 mt-1.5">Seleccionados: {form.cultivos.join(', ')}</p>
            )}
          </div>
          <button type="submit"
            className="w-full bg-cosecha-600 hover:bg-cosecha-700 text-white font-semibold py-2.5 rounded-xl transition">
            Agregar suscriptor
          </button>
        </form>

        {/* Lista con cola visual */}
        <div className="lg:col-span-2 card p-5">
          <p className="seccion-titulo mb-3">Suscriptores registrados ({lista.length})</p>
          {!lista.length ? (
            <div className="text-center py-12 text-gray-300">
              <div className="text-5xl mb-2">📲</div>
              <p className="text-sm text-gray-400">Aún no hay suscriptores. Agrega el primero.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {lista.map(s => {
                const estadoCola = cola[s.id]
                const cfg = estadoCola ? COLA_ICONO[estadoCola] : null
                return (
                  <div key={s.id}
                    className={`flex items-start gap-4 p-4 rounded-xl border transition ${
                      cfg ? `${cfg.bg} border-gray-200` : 'border-gray-100 hover:bg-gray-50'
                    }`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-800">{s.nombre}</p>
                        <span className="text-xs text-gray-400">+{s.telefono}</span>
                        <span className="text-xs bg-cosecha-100 text-cosecha-700 px-2 py-0.5 rounded-full font-medium">
                          📍 {s.departamento}
                        </span>
                      </div>
                      {s.cultivos && (
                        <p className="text-xs text-gray-500 mt-1">
                          🌱 {s.cultivos.split(',').filter(Boolean).join(' · ') || 'Sin cultivos'}
                        </p>
                      )}
                      {/* Estado de cola */}
                      {cfg && (
                        <p className={`text-xs font-semibold mt-1.5 ${cfg.color} ${estadoCola === 'enviando' ? 'animate-pulse' : ''}`}>
                          {cfg.ico} {cfg.txt}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {estadoCola !== 'enviando' && (
                        <button onClick={() => enviarUno(s)}
                          disabled={procesandoTodos}
                          className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-40">
                          📲 {estadoCola === 'enviado' ? 'Reenviar' : estadoCola === 'fallido' ? 'Reintentar' : 'Alerta'}
                        </button>
                      )}
                      {estadoCola === 'enviando' && (
                        <span className="text-xs text-blue-500 animate-pulse px-2">📤 enviando…</span>
                      )}
                      <button onClick={() => setEditando({
                          ...s,
                          cultivos: s.cultivos ? s.cultivos.split(',').filter(Boolean) : []
                        })}
                        disabled={procesandoTodos}
                        className="text-xs bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 font-semibold px-2.5 py-1.5 rounded-lg transition disabled:opacity-40"
                        title="Editar">
                        ✏️
                      </button>
                      <button onClick={() => setConfirmElim(s.id)}
                        disabled={procesandoTodos}
                        className="text-xs bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold px-2.5 py-1.5 rounded-lg transition disabled:opacity-40"
                        title="Eliminar">
                        🗑️
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal confirmación eliminar */}
      {confirmElim && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center space-y-4">
            <div className="text-4xl">🗑️</div>
            <p className="font-bold text-gray-800">¿Eliminar suscriptor?</p>
            <p className="text-sm text-gray-500">
              {lista.find(s => s.id === confirmElim)?.nombre} — esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3 justify-center pt-1">
              <button onClick={() => setConfirmElim(null)}
                className="border border-gray-300 text-gray-600 font-semibold px-5 py-2 rounded-xl hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button onClick={() => eliminar(confirmElim)}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2 rounded-xl transition">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal edición */}
      {editando && (
        <ModalEditar
          suscriptor={editando}
          departamentos={departamentos}
          onGuardar={guardarEdicion}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  )
}

function ModalEditar({ suscriptor, departamentos, onGuardar, onCerrar }) {
  const [form, setForm] = useState({
    nombre: suscriptor.nombre,
    telefono: suscriptor.telefono,
    departamento_ccdd: String(suscriptor.departamento_ccdd),
    cultivos: suscriptor.cultivos || [],
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggleCultivo = (nombre) => setForm(f => ({
    ...f,
    cultivos: f.cultivos.includes(nombre)
      ? f.cultivos.filter(c => c !== nombre)
      : [...f.cultivos, nombre]
  }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onGuardar(form)
  }

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-extrabold text-gray-800">✏️ Editar suscriptor</h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Nombre</label>
            <input className="input" value={form.nombre} required
              onChange={e => set('nombre', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">📱 Teléfono</label>
            <input className="input" value={form.telefono} required
              onChange={e => set('telefono', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">📍 Departamento</label>
            <select className="input" value={form.departamento_ccdd} required
              onChange={e => set('departamento_ccdd', e.target.value)}>
              <option value="">— Selecciona —</option>
              {departamentos.map(d => <option key={d.ccdd} value={d.ccdd}>{d.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              🌱 Cultivos
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
              {CULTIVOS_LISTA.map(c => {
                const sel = form.cultivos.includes(c.nombre)
                return (
                  <button key={c.id} type="button" onClick={() => toggleCultivo(c.nombre)}
                    className={`flex items-center gap-1.5 text-xs px-2.5 py-2 rounded-lg border text-left transition ${
                      sel ? 'border-cosecha-400 bg-cosecha-50 text-cosecha-700 font-semibold'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                    <span>{c.icono}</span>
                    <span className="truncate">{c.nombre}</span>
                    {sel && <span className="ml-auto text-cosecha-500">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCerrar}
              className="flex-1 border border-gray-300 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit"
              className="flex-1 bg-cosecha-600 hover:bg-cosecha-700 text-white font-semibold py-2.5 rounded-xl transition">
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
