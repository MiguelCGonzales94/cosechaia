import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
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

// Modal de alertas climáticas mes a mes
function ModalAlertas({ dpto, cultivos, onCerrar }) {
  const [cultivoId, setCultivoId] = useState('')
  const [meses, setMeses]         = useState([])
  const [cargando, setCargando]   = useState(false)

  useEffect(() => {
    if (!cultivoId) { setMeses([]); return }
    setCargando(true)
    api.alertasMensuales(dpto.ccdd, cultivoId)
      .then(setMeses)
      .catch(() => setMeses([]))
      .finally(() => setCargando(false))
  }, [cultivoId, dpto.ccdd])

  const cultivo = cultivos.find(c => c.id === cultivoId)

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cosecha-500 mb-0.5">
              Alertas climáticas
            </p>
            <h2 className="text-xl font-extrabold text-gray-800">{dpto.departamento}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-lg font-bold" style={{ color: colorDeProb(dpto.prob_media) }}>
                {pct(dpto.prob_media)}
              </span>
              <NivelBadge nivel={nivelDeProb(dpto.prob_media)} />
              <span className="text-xs text-gray-400">riesgo de pérdida (modelo ML)</span>
            </div>
          </div>
          <button onClick={onCerrar}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none mt-1">×</button>
        </div>

        {/* Selector de cultivo */}
        <div className="px-5 pt-4 pb-3 border-b border-gray-100">
          <label className="block text-sm font-medium text-gray-600 mb-1">
            🌱 ¿Qué cultivo vas a sembrar?
          </label>
          <select
            value={cultivoId}
            onChange={e => setCultivoId(e.target.value)}
            className="w-full text-sm font-semibold py-2.5 px-3 border-2 border-cosecha-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-cosecha-200">
            <option value="">— Selecciona un cultivo —</option>
            {cultivos.map(c => (
              <option key={c.id} value={c.id}>{c.icono} {c.nombre} ({c.dur} meses)</option>
            ))}
          </select>
        </div>

        {/* Tabla de 12 meses */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {!cultivoId && (
            <div className="text-center py-12 text-gray-300">
              <div className="text-5xl mb-2">🗓️</div>
              <p className="text-sm">Selecciona un cultivo para ver las alertas mes a mes</p>
            </div>
          )}

          {cultivoId && cargando && (
            <p className="text-center text-gray-400 animate-pulse py-8">Cargando alertas…</p>
          )}

          {cultivoId && !cargando && meses.length > 0 && (
            <div className="space-y-2">
              {/* Leyenda */}
              <div className="flex gap-3 flex-wrap mb-3 text-xs text-gray-500">
                <span>🔴 Alerta — evento climático en temporada de siembra/cosecha</span>
                <span>🟡 Aviso — evento climático fuera de temporada</span>
                <span>🟢 Ideal — sin riesgo, en temporada</span>
              </div>

              {meses.map((m, i) => {
                const cfg = NIVEL_CONFIG[m.nivel] || NIVEL_CONFIG.info
                return (
                  <div key={i}
                    className="rounded-xl px-4 py-3 flex items-center gap-3"
                    style={{ background: cfg.bg, border: `1.5px solid ${cfg.border}` }}>
                    {/* Icono nivel */}
                    <span className="text-base flex-shrink-0">{cfg.icono}</span>

                    {/* Mes y año */}
                    <div className="w-28 flex-shrink-0">
                      <p className="text-sm font-bold text-gray-800">{m.mes_nombre}</p>
                      <p className="text-xs text-gray-400">{m.anio}</p>
                    </div>

                    {/* Badges siembra / cosecha */}
                    <div className="flex gap-1 flex-shrink-0">
                      {m.es_siembra && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cosecha-100 text-cosecha-700">
                          🌱 Siembra
                        </span>
                      )}
                      {m.es_cosecha && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                          🌾 Cosecha
                        </span>
                      )}
                    </div>

                    {/* Datos climáticos */}
                    <div className="flex-1 text-xs text-gray-500 flex gap-3 flex-wrap">
                      {m.riesgo_helada === 1 && (
                        <span className="text-red-600 font-semibold">❄️ Helada ({m.pct_dias_helada?.toFixed(0)}% días)</span>
                      )}
                      {m.riesgo_sequia === 1 && (
                        <span className="text-amber-600 font-semibold">🏜️ Sequía</span>
                      )}
                      {m.temp_min_c != null && (
                        <span>🌡️ mín {m.temp_min_c}°C</span>
                      )}
                      {m.precip_prom_mm != null && (
                        <span>💧 {m.precip_prom_mm} mm</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400">
          Fuente: ENA 2022 (meses de siembra/cosecha) · Open-Meteo histórico 3 años (clima)
        </div>
      </div>
    </div>
  )
}

export default function MapaRiesgo() {
  const [datos, setDatos]       = useState([])
  const [cultivos, setCultivos] = useState([])
  const [sel, setSel]           = useState(null)
  const [modalDpto, setModalDpto] = useState(null)
  const [error, setError]       = useState(null)

  useEffect(() => {
    Promise.all([api.departamentos(), api.cultivos()])
      .then(([dptos, cults]) => {
        setDatos(dptos)
        setSel(dptos[0])
        setCultivos(cults)
      })
      .catch(e => setError(e.message))
  }, [])

  // Al hacer clic en el mapa abre el modal
  const handleSeleccion = (dpto) => {
    setSel(dpto)
    setModalDpto(dpto)
  }

  if (error) return <p className="card p-5 border-amber-200 bg-amber-50 text-amber-800">⚠️ {error}</p>
  if (!datos.length) return <p className="text-gray-400 animate-pulse">Cargando mapa…</p>

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold text-gray-800">Alertas climáticas por departamento</h1>
        <p className="text-gray-500">
          Haz clic en un departamento para ver las alertas mes a mes para tu cultivo.
        </p>
      </header>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Mapa */}
        <div className="lg:col-span-2 card p-4">
          <div className="h-[520px]">
            <MapaPeru datos={datos} onSeleccion={handleSeleccion} />
          </div>
          <div className="mt-3 px-1">
            <LeyendaMapa />
          </div>
          <p className="text-xs text-center text-gray-400 mt-2">
            👆 Haz clic en un departamento para ver alertas climáticas mes a mes
          </p>
        </div>

        {/* Panel lateral: detalle + ranking */}
        <div className="space-y-6">
          {sel && (
            <div className="card p-5">
              <p className="seccion-titulo">Departamento seleccionado</p>
              <h2 className="text-xl font-extrabold text-gray-800 mt-1">{sel.departamento}</h2>
              <div className="mt-3 flex items-center gap-3">
                <span className="text-4xl font-extrabold" style={{ color: colorDeProb(sel.prob_media) }}>
                  {pct(sel.prob_media)}
                </span>
                <NivelBadge nivel={nivelDeProb(sel.prob_media)} />
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <Fila k="Unidades agropecuarias" v={sel.total_unidades.toLocaleString()} />
                <Fila k="En riesgo alto" v={`${sel.unidades_riesgo_alto.toLocaleString()} (${pct(sel.pct_riesgo_alto, 0)})`} />
                <Fila k="Pérdida real reportada" v={pct(sel.tasa_perdida_real)} />
              </dl>
              <button
                onClick={() => setModalDpto(sel)}
                className="mt-4 w-full bg-cosecha-600 hover:bg-cosecha-700 text-white text-sm font-semibold py-2.5 rounded-xl transition">
                Ver alertas climáticas →
              </button>
            </div>
          )}

          <div className="card p-5">
            <p className="seccion-titulo mb-2">Ranking nacional</p>
            <ul className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
              {datos.map((d, i) => (
                <li key={d.ccdd}>
                  <button
                    onClick={() => { setSel(d); setModalDpto(d) }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition ${
                      sel?.ccdd === d.ccdd ? 'bg-cosecha-50' : 'hover:bg-gray-50'
                    }`}>
                    <span className="text-gray-400 w-5 text-right">{i + 1}</span>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colorDeProb(d.prob_media) }} />
                    <span className="flex-1 text-left text-gray-700">{d.departamento}</span>
                    <span className="font-semibold text-gray-800">{pct(d.prob_media, 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalDpto && (
        <ModalAlertas
          dpto={modalDpto}
          cultivos={cultivos}
          onCerrar={() => setModalDpto(null)}
        />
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
