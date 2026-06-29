import { useEffect, useState } from 'react'
import { api } from '../api/client.js'

const MESES_L = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                 'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const MESES_C = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const MES_ACTUAL = new Date().getMonth() + 1

function evaluarCompatibilidad(cultivo, calendario, dptoNombre) {
  if (!cultivo || !calendario) return null

  const dptoUpper = (dptoNombre || '').toUpperCase().trim()
  const registroEna = (cultivo.dptos_ena || []).find(
    d => d.departamento.toUpperCase().trim() === dptoUpper
  )
  const ena2022 = registroEna?.[2022] || null
  const ena2019 = registroEna?.[2019] || null
  const enaDpto = ena2022 ? ena2022.n_productores_estimados : (ena2019 ? ena2019.n_productores_estimados : 0)

  const mesesFrios = calendario.filter(m => m.riesgo_helada === 1)
  const mesesAptos = calendario.filter(m => m.riesgo_helada === 0)
  const ventanas = mesesAptos.filter(m => {
    for (let d = 0; d < cultivo.dur; d++) {
      if (calendario[(m.mes - 1 + d) % 12].riesgo_helada === 1) return false
    }
    return true
  })

  const enaBase = {
    ena2019, ena2022,
    enaTendencia: registroEna?.tendencia || null,
    enaPctCambio: registroEna?.pct_cambio ?? null,
  }
  const enaNula = { ena2019: null, ena2022: null, enaTendencia: null, enaPctCambio: null }

  if (enaDpto > 0) {
    if (mesesFrios.length === 0)
      return { apto: true, razon: null, mesesProblema: [], ventanas: [], ...enaBase }
    return {
      apto: 'parcial',
      razon: 'Registrado en ENA 2019 y/o ENA 2022 — este cultivo se produce en el departamento.',
      mesesProblema: mesesFrios.map(m => m.nombre),
      ventanas: ventanas.length > 0 ? ventanas.map(m => m.nombre) : mesesAptos.slice(0, 4).map(m => m.nombre),
      ...enaBase,
    }
  }
  if (ventanas.length === 0 && mesesFrios.length > 0)
    return { apto: false, razon: `La ENA 2022 no registra producción de ${cultivo.nombre} en este departamento y el clima no tiene meses favorables.`, mesesProblema: mesesFrios.map(m => m.nombre), ventanas: [], ...enaNula }
  if (mesesFrios.length > 0)
    return { apto: 'parcial', razon: 'Sin registros ENA aquí, pero el clima permite sembrar en temporada.', mesesProblema: mesesFrios.map(m => m.nombre), ventanas: ventanas.map(m => m.nombre), ...enaNula }
  return { apto: true, razon: null, mesesProblema: [], ventanas: [], ...enaNula }
}

const NIVEL_ESTILO = {
  ambos:  { bg:'#fff1f1', border:'#f87171', color:'#7f1d1d', icono:'⚠️', txt:'Helada + Sequía' },
  helada: { bg:'#fff1f1', border:'#fca5a5', color:'#dc2626', icono:'❄️', txt:'Riesgo de helada' },
  sequia: { bg:'#fffbeb', border:'#fcd34d', color:'#92400e', icono:'🏜️', txt:'Zona seca / sequía' },
  ok:     { bg:'#f0fdf4', border:'#86efac', color:'#166534', icono:'✅', txt:'Condiciones favorables' },
}

function nivelMes(m) {
  if (m.riesgo_helada && m.riesgo_sequia) return 'ambos'
  if (m.riesgo_helada) return 'helada'
  if (m.riesgo_sequia) return 'sequia'
  return 'ok'
}

export default function SembrarEna() {
  const [departamentos, setDepartamentos] = useState([])
  const [cultivos, setCultivos]           = useState([])
  const [dptoSel, setDptoSel]             = useState(null)
  const [cultivoSel, setCultivoSel]       = useState(null)
  const [calendario, setCalendario]       = useState(null)
  const [cargando, setCargando]           = useState(false)
  const [resultado, setResultado]         = useState(null)
  const [recojoClima, setRecojoClima]     = useState(null)
  const [siebraCosecha, setSiebraCosecha] = useState(null)

  useEffect(() => {
    Promise.all([api.departamentos(), api.cultivos()])
      .then(([dptos, cults]) => {
        setDepartamentos(dptos.map(d => ({ ccdd: d.ccdd, nombre: d.departamento }))
                              .sort((a,b) => a.nombre.localeCompare(b.nombre)))
        setCultivos(cults)
      }).catch(() => {})
  }, [])

  const seleccionarDpto = async (ccdd) => {
    const d = departamentos.find(x => x.ccdd === Number(ccdd))
    setDptoSel(d || null); setCalendario(null); setResultado(null)
    setRecojoClima(null); setSiebraCosecha(null)
    if (!d) return
    setCargando(true)
    try {
      const [est, rec, sc] = await Promise.all([
        api.estacional(d.ccdd), api.recojoClimatico(d.ccdd), api.siebraCosecha(d.ccdd),
      ])
      setCalendario(est.meses); setRecojoClima(rec); setSiebraCosecha(sc)
    } finally { setCargando(false) }
  }

  const seleccionarCultivo = (id) => {
    setCultivoSel(cultivos.find(c => c.id === id) || null)
    setResultado(null)
  }

  const calcularSiembra = (mesInicio) => {
    if (!cultivoSel) return
    const dur = cultivoSel.dur
    const mesCosecha = (mesInicio + dur) % 12
    const mesesRiesgo = []
    for (let d = 0; d < dur; d++) {
      const m = calendario[(mesInicio + d) % 12]
      if (m.riesgo_helada || m.riesgo_sequia) mesesRiesgo.push({ mes: m.nombre, nivel: nivelMes(m) })
    }
    setResultado({ mesInicio, mesCosecha, mesesRiesgo, cultivo: cultivoSel })
  }

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-800">Sembrar con ENA</h1>
        <p className="text-gray-500 text-sm mt-1">
          Datos reales de la Encuesta Nacional Agropecuaria — cuándo siembran y cosechan los productores de tu zona.
        </p>
      </div>

      {/* Selectores */}
      <div className="card p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">📍 ¿De qué departamento eres?</label>
            <select onChange={e => seleccionarDpto(e.target.value)}
              className="w-full text-base font-semibold py-3.5 px-4 border-2 border-cosecha-600 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-cosecha-200">
              <option value="">— Selecciona —</option>
              {departamentos.map(d => <option key={d.ccdd} value={d.ccdd}>{d.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">🌱 ¿Qué vas a sembrar?</label>
            <select onChange={e => seleccionarCultivo(e.target.value)}
              className="w-full text-base font-semibold py-3.5 px-4 border-2 border-cosecha-600 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-cosecha-200">
              <option value="">— Elige tu cultivo —</option>
              {cultivos.map(c => <option key={c.id} value={c.id}>{c.icono} {c.nombre} ({c.dur} meses)</option>)}
            </select>
          </div>
        </div>

        {/* Panel ENA + meses */}
        {cultivoSel && (() => {
          const compat  = evaluarCompatibilidad(cultivoSel, calendario, dptoSel?.nombre)
          const ena2019 = compat?.ena2019 || null
          const ena2022 = compat?.ena2022 || null
          if (!compat) return (
            <div className="mt-3 bg-cosecha-50 border border-cosecha-200 rounded-xl px-4 py-2.5 flex items-center gap-3">
              <span className="text-2xl">{cultivoSel.icono}</span>
              <div>
                <p className="text-sm font-semibold text-cosecha-700">{cultivoSel.nombre}</p>
                <p className="text-xs text-cosecha-600">{cultivoSel.dur} meses · {cultivoSel.zona}</p>
              </div>
            </div>
          )

          const BadgeEna = ({ d2019, d2022 }) => {
            const tendencia = compat?.enaTendencia || null
            const iconoTend = tendencia === 'nuevo'       ? { ico: '🆕', txt: 'Nuevo en 2022', color: 'text-blue-600' }
                            : tendencia === 'desaparecio' ? { ico: '⚠️', txt: 'Sin dato en 2022', color: 'text-amber-600' }
                            : tendencia === 'sube'        ? { ico: '📈', txt: 'Más productores en 2022', color: 'text-green-600' }
                            : tendencia === 'baja'        ? { ico: '📉', txt: 'Menos productores en 2022', color: 'text-red-600' }
                            : tendencia === 'estable'     ? { ico: '→',  txt: 'Similar en ambos años', color: 'text-gray-500' }
                            : null
            const FilaAnio = ({ anio, datos }) => (
              <div className="flex-1 min-w-0">
                <p className={`font-semibold ${datos ? 'text-blue-700' : 'text-gray-400'}`}>ENA {anio}</p>
                {datos ? (
                  <>
                    <p>~{datos.n_productores_estimados.toLocaleString('es-PE')} agricultores</p>
                    <p>~{datos.sup_cosechada_ha_estimada.toLocaleString('es-PE')} ha cosechadas</p>
                    {datos.produccion_kg_estimada > 0 && <p>~{(datos.produccion_kg_estimada/1000).toLocaleString('es-PE',{maximumFractionDigits:0})} t producidas</p>}
                  </>
                ) : <p className="text-gray-400 italic">No registrado</p>}
              </div>
            )
            return (
              <div className="mt-2 bg-blue-50 border border-blue-200 rounded-md px-3 py-2 text-xs text-blue-800">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold">📊 Fuente: ENA INEI (estimaciones expandidas)</p>
                  {iconoTend && <span className={`font-semibold ${iconoTend.color}`}>{iconoTend.ico} {iconoTend.txt}</span>}
                </div>
                <div className="flex gap-4">
                  <FilaAnio anio={2019} datos={d2019} />
                  <div className="w-px bg-blue-200" />
                  <FilaAnio anio={2022} datos={d2022} />
                </div>
              </div>
            )
          }

          const MIN_ENCUESTADOS = 3
          const dataSC = siebraCosecha?.[cultivoSel.nombre]
          const mesesSiembra = (dataSC?.siembra || []).filter(m => m.productores >= MIN_ENCUESTADOS)
          const mesesCosecha = (dataSC?.cosecha || []).filter(m => m.productores >= MIN_ENCUESTADOS)
          const pocosDatos   = (dataSC?.siembra || []).length > 0 && mesesSiembra.length === 0
          const sinRegistroEna = !ena2019 && !ena2022

          const IconoClima = ({ helada, sequia, precip }) => {
            if (helada && sequia) return <span>⚠️</span>
            if (helada)           return <span>❄️</span>
            if (sequia)           return <span>🏜️</span>
            if (precip >= 100)    return <span>🌧️</span>
            if (precip >= 40)     return <span>🌦️</span>
            return <span>☀️</span>
          }
          const FilaMes = ({ item }) => (
            <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-gray-100 text-sm">
              <IconoClima helada={item.riesgo_helada} sequia={item.riesgo_sequia} precip={item.precip_mm} />
              <span className="font-semibold text-gray-800 w-24">{item.mes_nombre}</span>
              <span className="text-gray-400 text-xs flex-1">
                {item.temp_min_c != null && `mín ${item.temp_min_c}°C`}{item.precip_mm != null && ` · ${item.precip_mm} mm`}
              </span>
            </div>
          )

          return (
            <div className="mt-3 rounded-xl border-2 border-cosecha-200 bg-cosecha-50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{cultivoSel.icono}</span>
                <div>
                  <p className="text-base font-bold text-cosecha-800">{cultivoSel.nombre} en {dptoSel?.nombre}</p>
                  <p className="text-xs text-cosecha-600">{cultivoSel.dur} meses de crecimiento · {cultivoSel.zona}</p>
                </div>
              </div>

              {(sinRegistroEna || pocosDatos) ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-700">
                    ⚠️ La ENA 2022 tiene muy pocos registros de este cultivo en {dptoSel?.nombre}.
                    Toca un mes del calendario para simular cuándo cosecharías.
                  </p>
                </div>
              ) : (
                <>
                  {mesesSiembra.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-cosecha-700 mb-1">🌱 Meses en que productores siembran (ENA 2022)</p>
                      <div className="space-y-1">{mesesSiembra.map(m => <FilaMes key={m.mes} item={m} />)}</div>
                    </div>
                  )}
                  {mesesCosecha.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-cosecha-700 mb-1">🌾 Meses en que productores cosechan (ENA 2022)</p>
                      <div className="space-y-1">{mesesCosecha.map(m => <FilaMes key={m.mes} item={m} />)}</div>
                    </div>
                  )}
                </>
              )}

              <BadgeEna d2019={ena2019} d2022={ena2022} />
              <p className="text-xs text-gray-400">☀️ ❄️ 🌧️ 🏜️ = condiciones climáticas del mes (informativo) · Toca un mes del calendario para calcular tu cosecha</p>
            </div>
          )
        })()}
      </div>

      {/* Calendario 12 meses */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-1">
          <p className="seccion-titulo text-cosecha-600">🗓️ Riesgos climáticos — Todo el año</p>
          {dptoSel && <span className="text-xs font-semibold text-gray-400">{dptoSel.nombre}</span>}
        </div>
        <p className="text-sm text-gray-500 mb-4">
          {cultivoSel ? `Toca un mes para calcular cuándo sembrar tu ${cultivoSel.nombre}` : 'Elige también un cultivo para calcular la siembra'}
        </p>

        {!dptoSel && (
          <div className="text-center py-10 text-gray-300">
            <div className="text-5xl mb-2">🗓️</div>
            <p className="text-sm">Selecciona tu departamento para ver el calendario</p>
          </div>
        )}
        {cargando && <div className="text-center py-10 text-gray-400 animate-pulse">Cargando calendario…</div>}

        {!cargando && calendario && (
          <div className="flex flex-col gap-2">
            {calendario.map((m) => {
              const nivel = nivelMes(m)
              const s = NIVEL_ESTILO[nivel]
              const esActual = m.mes === MES_ACTUAL
              const tieneCultivo = !!cultivoSel
              return (
                <button key={m.mes} onClick={() => tieneCultivo && calcularSiembra(m.mes - 1)}
                  className={`w-full text-left rounded-xl px-4 py-3 flex items-center gap-3 transition ${tieneCultivo ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'}`}
                  style={{ background: s.bg, border: `${esActual ? '2px' : '1px'} solid ${esActual ? s.color : s.border}` }}>
                  <span className="text-xl flex-shrink-0">{s.icono}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-semibold text-gray-800">{m.nombre}</span>
                      {esActual && <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full" style={{background: s.color}}>Este mes</span>}
                      {cultivoSel && <span className="text-xs text-gray-400 ml-1">→ cosecha en {MESES_C[(m.mes - 1 + cultivoSel.dur) % 12]}</span>}
                    </div>
                    <span className="text-xs font-medium" style={{color: s.color}}>{s.txt}</span>
                    {m.temp_min_prom != null && <span className="text-xs text-gray-400 ml-2">· mín {m.temp_min_prom}°C · {Math.round(m.precip_prom_mensual)} mm</span>}
                  </div>
                  {tieneCultivo && <span className="text-gray-300 text-lg flex-shrink-0">›</span>}
                </button>
              )
            })}
          </div>
        )}

        {resultado && (
          <div className={`mt-4 rounded-xl border-2 p-4 ${resultado.mesesRiesgo.length > 0 ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-300'}`}>
            <div className="flex items-start gap-3">
              <span className="text-3xl flex-shrink-0">{resultado.mesesRiesgo.length > 0 ? '⚠️' : '🎉'}</span>
              <div>
                <p className="text-base font-bold text-gray-800">
                  Siembro en <span className="text-cosecha-700">{MESES_L[resultado.mesInicio]}</span> → Cosecho en <span className="text-cosecha-700">{MESES_L[resultado.mesCosecha]}</span>
                </p>
                <p className="text-sm text-gray-500 mt-0.5">{resultado.cultivo.icono} {resultado.cultivo.nombre} · {resultado.cultivo.dur} meses</p>
                {resultado.mesesRiesgo.length > 0 ? (
                  <div className="mt-2 bg-red-100 border border-red-200 rounded-lg p-3">
                    <p className="text-sm font-semibold text-red-700 mb-1">Meses con riesgo durante el crecimiento:</p>
                    <p className="text-sm text-gray-700">{resultado.mesesRiesgo.map(r => `${NIVEL_ESTILO[r.nivel]?.icono} ${r.mes}`).join(' · ')}</p>
                    <p className="text-xs text-gray-500 mt-2">Considera proteger el cultivo o elige otro mes.</p>
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-green-700 mt-2">✅ Todo el período tiene condiciones favorables en {dptoSel?.nombre}.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {calendario && (
          <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-gray-100">
            {Object.entries(NIVEL_ESTILO).map(([k, s]) => (
              <span key={k} className="flex items-center gap-1.5 text-xs text-gray-400">
                <span className="w-3 h-3 rounded-sm inline-block" style={{background: s.color}} />
                {s.icono} {s.txt}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Recojo climático */}
      {cultivoSel && recojoClima && recojoClima[cultivoSel.nombre] && (
        <div className="card p-5">
          <p className="seccion-titulo text-cosecha-600 mb-1">🌦️ ¿Cuándo cosechan y qué clima hay? — Datos reales ENA 2022</p>
          <p className="text-sm text-gray-500 mb-4">Meses en que los productores de {dptoSel?.nombre} recogieron {cultivoSel.nombre}.</p>
          <div className="flex flex-col gap-2">
            {recojoClima[cultivoSel.nombre].map((r, i) => {
              const ico = r.riesgo_helada && r.riesgo_sequia ? '⚠️' : r.riesgo_helada ? '❄️' : r.riesgo_sequia ? '🏜️' : r.precip_prom_mm >= 100 ? '🌧️' : r.precip_prom_mm >= 40 ? '🌦️' : '☀️'
              const bg  = r.riesgo_helada ? '#fff1f1' : r.riesgo_sequia ? '#fffbeb' : '#f0fdf4'
              const brd = r.riesgo_helada ? '#fca5a5' : r.riesgo_sequia ? '#fcd34d' : '#86efac'
              return (
                <div key={i} className="rounded-xl px-4 py-3 flex items-center gap-4" style={{ background: bg, border: `1px solid ${brd}` }}>
                  <span className="text-2xl flex-shrink-0">{ico}</span>
                  <div className="flex-1">
                    <span className="text-base font-semibold text-gray-800">{r.mes_nombre}</span>
                    <span className="text-sm text-gray-600 ml-2">{r.condicion_climatica}</span>
                  </div>
                  <div className="text-right text-xs text-gray-500 space-y-0.5">
                    {r.temp_min_prom_c != null && <p>🌡️ mín {r.temp_min_prom_c}°C</p>}
                    {r.precip_prom_mm  != null && <p>💧 {r.precip_prom_mm} mm</p>}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-gray-400 mt-3">Fuente: ENA 2022 (INEI) · Clima: Open-Meteo histórico 3 años</p>
        </div>
      )}
    </div>
  )
}
