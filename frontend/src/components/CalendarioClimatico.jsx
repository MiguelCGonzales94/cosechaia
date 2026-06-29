import { useEffect, useState } from 'react'
import { api } from '../api/client.js'

const ABREV = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// Color de cada mes según su riesgo climático
function colorMes(m) {
  if (m.riesgo_helada && m.riesgo_sequia) return '#b91c1c' // rojo oscuro
  if (m.riesgo_helada) return '#ef4444'                    // rojo (helada)
  if (m.riesgo_sequia) return '#f59e0b'                    // ámbar (seco)
  return '#16a34a'                                         // verde (favorable)
}

export default function CalendarioClimatico({ ccdd }) {
  const [data, setData] = useState(null)
  const [mesSel, setMesSel] = useState(new Date().getMonth() + 1)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!ccdd) { setData(null); return }
    setError(null)
    api.estacional(ccdd).then(setData).catch((e) => setError(e.message))
  }, [ccdd])

  if (!ccdd) {
    return (
      <div className="card p-6 text-center text-gray-400">
        🗓️ Selecciona un departamento para ver su calendario climático y de cultivos.
      </div>
    )
  }
  if (error) return <div className="card p-5 text-amber-700">⚠️ {error}</div>
  if (!data) return <div className="card p-6 text-gray-400 animate-pulse">Cargando calendario…</div>

  const mes = data.meses.find((m) => m.mes === mesSel)

  return (
    <div className="card p-6 space-y-5">
      <div>
        <p className="seccion-titulo">Calendario climático y de cultivos</p>
        <h2 className="font-bold text-gray-800">{data.departamento} — elige un mes</h2>
      </div>

      {/* Tira de 12 meses (visualización del año) */}
      <div className="grid grid-cols-12 gap-1.5">
        {data.meses.map((m) => {
          const sel = m.mes === mesSel
          return (
            <button key={m.mes} onClick={() => setMesSel(m.mes)}
              title={`${m.nombre}: ${m.verdict}`}
              className={`flex flex-col items-center py-2 rounded-lg transition ${sel ? 'ring-2 ring-gray-800' : 'hover:opacity-80'}`}
              style={{ backgroundColor: colorMes(m) }}>
              <span className="text-[10px] font-bold text-white">{ABREV[m.mes]}</span>
              <span className="text-[9px] text-white/90">{Math.round(m.pct_dias_helada)}%</span>
            </button>
          )
        })}
      </div>
      <div className="flex gap-4 text-xs text-gray-500">
        <Leyenda color="#16a34a" txt="Favorable" />
        <Leyenda color="#f59e0b" txt="Seco" />
        <Leyenda color="#ef4444" txt="Helada" />
        <Leyenda color="#b91c1c" txt="Helada + sequía" />
        <span className="ml-auto">% = días con helada</span>
      </div>

      {/* Detalle del mes seleccionado */}
      {mes && (
        <div className="border-t border-gray-100 pt-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-lg font-extrabold text-gray-800">{mes.nombre}</span>
            <span className="px-3 py-1 rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: colorMes(mes) }}>{mes.verdict}</span>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <Metrica label="Días con helada" valor={`${Math.round(mes.pct_dias_helada)}%`} />
            <Metrica label="Temp. mínima" valor={mes.temp_min_prom != null ? `${mes.temp_min_prom}°C` : '—'} />
            <Metrica label="Lluvia mensual" valor={mes.precip_prom_mensual != null ? `${Math.round(mes.precip_prom_mensual)} mm` : '—'} />
          </div>

          {/* Alerta temprana del mes */}
          {(mes.riesgo_helada || mes.riesgo_sequia) ? (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-sm mb-4">
              ⚠️ <b>Alerta temprana:</b> {mes.nombre} es un mes de{' '}
              {mes.riesgo_helada ? 'heladas' : ''}{mes.riesgo_helada && mes.riesgo_sequia ? ' y ' : ''}
              {mes.riesgo_sequia ? 'sequía' : ''} en {data.departamento}. Evita exponer cultivos sensibles
              y prevé protección (riego, cobertores) o pospón la siembra.
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-3 text-sm mb-4">
              ✅ {mes.nombre} presenta condiciones climáticas favorables en {data.departamento}.
            </div>
          )}

          {/* Cultivos típicos de la zona en ese mes */}
          <div>
            <p className="text-sm font-medium text-gray-600 mb-2">
              Cultivos que los productores de {data.departamento} suelen sembrar en {mes.nombre}:
            </p>
            {mes.cultivos.length ? (
              <div className="flex flex-wrap gap-2">
                {mes.cultivos.map((c) => (
                  <span key={c} className="bg-cosecha-50 text-cosecha-700 border border-cosecha-200 px-3 py-1 rounded-full text-sm">
                    🌱 {c.toLowerCase()}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">Pocos registros de siembra en este mes para esta zona.</p>
            )}
            <p className="text-[11px] text-gray-400 mt-2">
              Basado en la práctica real de los productores (ENA). Fuente clima: Open-Meteo.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function Leyenda({ color, txt }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} /> {txt}
    </span>
  )
}

function Metrica({ label, valor }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold text-gray-800">{valor}</p>
    </div>
  )
}
