import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import heroImg from '../assets/hero-cosecha.jpg'
import MapaPeru from '../components/MapaPeru.jsx'
import LeyendaMapa from '../components/LeyendaMapa.jsx'
import NivelBadge from '../components/NivelBadge.jsx'
import { nivelDeProb, colorDeProb, pct } from '../lib/riesgo.js'

const NIVEL_CONFIG = {
  alerta: { bg: '#fff1f1', border: '#f87171', color: '#b91c1c', icono: '🔴', txt: 'Alerta' },
  aviso:  { bg: '#fffbeb', border: '#fcd34d', color: '#92400e', icono: '🟡', txt: 'Aviso' },
  ideal:  { bg: '#f0fdf4', border: '#86efac', color: '#166534', icono: '🟢', txt: 'Ideal' },
  info:   { bg: '#f8fafc', border: '#e2e8f0', color: '#64748b', icono: '⚪', txt: ''      },
}

function ModalAlertas({ dpto, cultivos, onCerrar }) {
  const [cultivoId, setCultivoId] = useState('')
  const [meses, setMeses]         = useState([])
  const [cargando, setCargando]   = useState(false)

  useEffect(() => {
    if (!cultivoId) { setMeses([]); return }
    setCargando(true)
    api.alertasMensuales(dpto.ccdd, cultivoId)
      .then(setMeses).catch(() => setMeses([]))
      .finally(() => setCargando(false))
  }, [cultivoId, dpto.ccdd])

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cosecha-500 mb-0.5">Alertas climáticas</p>
            <h2 className="text-xl font-extrabold text-gray-800">{dpto.departamento}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-lg font-bold" style={{ color: colorDeProb(dpto.prob_media) }}>{pct(dpto.prob_media)}</span>
              <NivelBadge nivel={nivelDeProb(dpto.prob_media)} />
              <span className="text-xs text-gray-400">riesgo de pérdida (modelo ML)</span>
            </div>
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none mt-1">×</button>
        </div>

        {/* Selector cultivo */}
        <div className="px-5 pt-4 pb-3 border-b border-gray-100">
          <label className="block text-sm font-medium text-gray-600 mb-1">🌱 ¿Qué cultivo vas a sembrar?</label>
          <select value={cultivoId} onChange={e => setCultivoId(e.target.value)}
            className="w-full text-sm font-semibold py-2.5 px-3 border-2 border-cosecha-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-cosecha-200">
            <option value="">— Selecciona un cultivo —</option>
            {cultivos.map(c => <option key={c.id} value={c.id}>{c.icono} {c.nombre} ({c.dur} meses)</option>)}
          </select>
        </div>

        {/* Tabla 12 meses */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {!cultivoId && (
            <div className="text-center py-12 text-gray-300">
              <div className="text-5xl mb-2">🗓️</div>
              <p className="text-sm">Selecciona un cultivo para ver las alertas mes a mes</p>
            </div>
          )}
          {cultivoId && cargando && <p className="text-center text-gray-400 animate-pulse py-8">Cargando alertas…</p>}
          {cultivoId && !cargando && meses.length > 0 && (
            <div className="space-y-2">
              <div className="flex gap-3 flex-wrap mb-3 text-xs text-gray-500">
                <span>🔴 Alerta — evento climático en temporada de siembra/cosecha</span>
                <span>🟡 Aviso — evento climático fuera de temporada</span>
                <span>🟢 Ideal — sin riesgo, en temporada</span>
              </div>
              {meses.map((m, i) => {
                const cfg = NIVEL_CONFIG[m.nivel] || NIVEL_CONFIG.info
                return (
                  <div key={i} className="rounded-xl px-4 py-3 flex items-center gap-3"
                    style={{ background: cfg.bg, border: `1.5px solid ${cfg.border}` }}>
                    <span className="text-base flex-shrink-0">{cfg.icono}</span>
                    <div className="w-28 flex-shrink-0">
                      <p className="text-sm font-bold text-gray-800">{m.mes_nombre}</p>
                      <p className="text-xs text-gray-400">{m.anio}</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {m.es_siembra && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cosecha-100 text-cosecha-700">🌱 Siembra</span>}
                      {m.es_cosecha && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">🌾 Cosecha</span>}
                    </div>
                    <div className="flex-1 text-xs text-gray-500 flex gap-3 flex-wrap">
                      {m.riesgo_helada === 1 && <span className="text-red-600 font-semibold">❄️ Helada ({m.pct_dias_helada?.toFixed(0)}% días)</span>}
                      {m.riesgo_sequia === 1  && <span className="text-amber-600 font-semibold">🏜️ Sequía</span>}
                      {m.temp_min_c    != null && <span>🌡️ mín {m.temp_min_c}°C</span>}
                      {m.precip_prom_mm!= null && <span>💧 {m.precip_prom_mm} mm</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400">
          Fuente: ENA 2022 (meses de siembra/cosecha) · Open-Meteo histórico 3 años (clima)
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [datos, setDatos]         = useState([])
  const [cultivos, setCultivos]   = useState([])
  const [sel, setSel]             = useState(null)
  const [modalDpto, setModalDpto] = useState(null)
  const [error, setError]         = useState(null)

  useEffect(() => {
    Promise.all([api.departamentos(), api.cultivos()])
      .then(([dptos, cults]) => {
        setDatos(dptos); setSel(dptos[0]); setCultivos(cults)
      }).catch(e => setError(e.message))
  }, [])

  const handleSeleccion = (dpto) => { setSel(dpto); setModalDpto(dpto) }

  if (error) return <p className="card p-5 border-amber-200 bg-amber-50 text-amber-800">⚠️ {error}</p>

  return (
    <div className="space-y-5">

      {/* Hero */}
      <div className="rounded-3xl overflow-hidden relative min-h-[175px] flex items-end p-8 shadow-cardhover">
        <img src={heroImg} alt="Agricultor andino con papas" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{background:'linear-gradient(100deg,rgba(20,45,10,.96) 0%,rgba(40,80,20,.82) 45%,rgba(70,140,40,.25) 100%)'}} />
        <div className="relative w-full">
          <p className="text-cosecha-200 text-xs font-semibold uppercase tracking-widest mb-1">CosechaIA · Alerta temprana</p>
          <h1 className="text-white text-2xl font-extrabold mb-2 max-w-xl leading-tight">¿Tu cosecha está en riesgo?</h1>
          <p className="text-white/75 text-sm">Haz clic en tu departamento para ver las alertas climáticas mes a mes.</p>
        </div>
      </div>

      {/* Mapa + panel lateral */}
      {!datos.length ? (
        <p className="text-gray-400 animate-pulse text-center py-10">Cargando mapa…</p>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card p-4">
            <div className="h-[520px]">
              <MapaPeru datos={datos} onSeleccion={handleSeleccion} />
            </div>
            <div className="mt-3 px-1"><LeyendaMapa /></div>
            <p className="text-xs text-center text-gray-400 mt-2">👆 Haz clic en un departamento para ver alertas climáticas mes a mes</p>
          </div>

          <div className="space-y-4">
            {/* Botón Sembrar con ENA */}
            <Link to="/sembrar"
              className="block card p-6 border-2 border-cosecha-300 hover:border-cosecha-500 hover:shadow-md transition group">
              <div className="flex items-center gap-4">
                <span className="text-4xl">🌱</span>
                <div className="flex-1">
                  <p className="text-base font-extrabold text-cosecha-800 group-hover:text-cosecha-600">
                    Sembrar con ENA
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Descubre cuándo siembran y cosechan los productores de tu zona — con datos reales de la encuesta nacional.
                  </p>
                </div>
                <span className="text-cosecha-400 text-2xl group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>

            {/* Botón Suscriptores */}
            <Link to="/suscriptores"
              className="block card p-6 border-2 border-blue-200 hover:border-blue-400 hover:shadow-md transition group">
              <div className="flex items-center gap-4">
                <span className="text-4xl">📲</span>
                <div className="flex-1">
                  <p className="text-base font-extrabold text-blue-800 group-hover:text-blue-600">
                    Recibir alertas por WhatsApp
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Regístrate y te avisamos cuando haya helada, sequía o lluvia intensa en tu departamento.
                  </p>
                </div>
                <span className="text-blue-400 text-2xl group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>

            {/* Botón Casos de éxito */}
            <Link to="/casos"
              className="block card p-6 border-2 border-amber-200 hover:border-amber-400 hover:shadow-md transition group">
              <div className="flex items-center gap-4">
                <span className="text-4xl">🌍</span>
                <div className="flex-1">
                  <p className="text-base font-extrabold text-amber-800 group-hover:text-amber-600">
                    Casos de éxito
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Conoce cómo los sistemas de alerta temprana cambiaron la vida de agricultores en Rwanda, Vietnam y Kirguistán.
                  </p>
                </div>
                <span className="text-amber-400 text-2xl group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>
          </div>
        </div>
      )}

      {modalDpto && (
        <ModalAlertas dpto={modalDpto} cultivos={cultivos} onCerrar={() => setModalDpto(null)} />
      )}
    </div>
  )
}

function Fila({ k, v }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-500">{k}</dt>
      <dd className="font-semibold text-gray-800">{v}</dd>
    </div>
  )
}
