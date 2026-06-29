import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import NivelBadge from '../components/NivelBadge.jsx'
import { colorDeProb, pct } from '../lib/riesgo.js'

const ESTADO_INICIAL = {
  departamento_ccdd: '',
  superficie_ha: 1.5,
  num_cultivos: 3,
  usa_pesticida: false,
  usa_fertilizante_quimico: false,
  recibio_asistencia_tecnica: false,
  recibio_capacitacion: false,
  tiene_riego: false,
  tiene_credito: false,
  usa_semilla_certificada: false,
}

const PRACTICAS = [
  { campo: 'tiene_riego',               icono: '💧', label: 'Tiene riego' },
  { campo: 'recibio_asistencia_tecnica',icono: '🧑‍🌾', label: 'Asistencia técnica' },
  { campo: 'recibio_capacitacion',      icono: '📚', label: 'Recibió capacitación' },
  { campo: 'tiene_credito',             icono: '🏦', label: 'Acceso a crédito' },
  { campo: 'usa_fertilizante_quimico',  icono: '🧪', label: 'Fertilizante químico' },
  { campo: 'usa_pesticida',             icono: '🐛', label: 'Usa pesticida' },
  { campo: 'usa_semilla_certificada',   icono: '🌱', label: 'Semilla certificada' },
]

// Colores de nivel de riesgo para comparativa
const COLOR_NIVEL = { Alto: '#dc2626', Medio: '#f59e0b', Bajo: '#16a34a' }

export default function Simulador() {
  const [form, setForm]               = useState(ESTADO_INICIAL)
  const [departamentos, setDepts]     = useState([])
  const [perfilTipico, setPerfilTipico] = useState(null)
  const [resultado, setResultado]     = useState(null)
  const [cargando, setCargando]       = useState(false)
  const [cargandoPerfil, setCargandoPerfil] = useState(false)
  const [error, setError]             = useState(null)

  useEffect(() => {
    api.departamentos()
      .then(d => setDepts(d.map(x => ({ ccdd: x.ccdd, nombre: x.departamento, prob_media: x.prob_media }))
                           .sort((a,b) => a.nombre.localeCompare(b.nombre))))
      .catch(() => {})
  }, [])

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))

  const seleccionarDpto = async (ccdd) => {
    set('departamento_ccdd', ccdd)
    setResultado(null)
    if (!ccdd) { setPerfilTipico(null); return }
    setCargandoPerfil(true)
    try {
      const perfil = await api.perfilTipico(Number(ccdd))
      setPerfilTipico(perfil)
      // Pre-llenar con valores típicos del departamento
      setForm(f => ({
        ...f,
        departamento_ccdd: ccdd,
        superficie_ha: perfil.sup_ha_mediana || 1.5,
        num_cultivos: perfil.num_cultivos || 2,
        tiene_riego: (perfil.pct_riego || 0) >= 0.5,
        recibio_asistencia_tecnica: (perfil.pct_asistencia || 0) >= 0.5,
        recibio_capacitacion: (perfil.pct_capacit || 0) >= 0.5,
        usa_fertilizante_quimico: (perfil.pct_fertilizante || 0) >= 0.5,
        usa_pesticida: (perfil.pct_pesticida || 0) >= 0.5,
        tiene_credito: (perfil.pct_credito || 0) >= 0.5,
      }))
    } catch { setPerfilTipico(null) }
    finally { setCargandoPerfil(false) }
  }

  const enviar = async (e) => {
    e.preventDefault()
    setCargando(true); setError(null); setResultado(null)
    try {
      const payload = { ...form }
      if (!payload.departamento_ccdd) delete payload.departamento_ccdd
      else payload.departamento_ccdd = Number(payload.departamento_ccdd)
      // Pasar region y dominio del perfil típico si existen
      if (perfilTipico) {
        payload.region = perfilTipico.region
        payload.dominio = perfilTipico.dominio
      }
      payload.superficie_ha = Number(payload.superficie_ha)
      payload.num_cultivos  = Number(payload.num_cultivos)
      setResultado(await api.predecir(payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false) }
  }

  const dptoSel = departamentos.find(d => d.ccdd === Number(form.departamento_ccdd))

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold text-gray-800">Simulador de riesgo</h1>
        <p className="text-gray-500 text-sm mt-1">
          El modelo ML estima la probabilidad de pérdida basándose en tu perfil como productor — igual que los datos de la ENA 2022.
        </p>
      </header>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Formulario */}
        <form onSubmit={enviar} className="card p-6 space-y-5">

          {/* Departamento */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">📍 ¿De qué departamento eres?</label>
            <select className="input" value={form.departamento_ccdd}
              onChange={e => seleccionarDpto(e.target.value)}>
              <option value="">— Selecciona tu departamento —</option>
              {departamentos.map(d => <option key={d.ccdd} value={d.ccdd}>{d.nombre}</option>)}
            </select>
          </div>

          {/* Región auto-derivada (solo informativo) */}
          {perfilTipico && (
            <div className="flex items-center gap-2 bg-cosecha-50 border border-cosecha-200 rounded-xl px-4 py-2.5 text-sm">
              <span className="text-lg">
                {perfilTipico.region_nombre === 'Costa' ? '🏖️' : perfilTipico.region_nombre === 'Selva' ? '🌿' : '⛰️'}
              </span>
              <div>
                <span className="font-semibold text-cosecha-700">Región natural: {perfilTipico.region_nombre}</span>
                {cargandoPerfil
                  ? <span className="text-xs text-gray-400 ml-2">Cargando perfil típico…</span>
                  : <span className="text-xs text-gray-500 ml-2">— derivado automáticamente del departamento</span>
                }
              </div>
            </div>
          )}

          {/* Superficie y cultivos */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">📐 Superficie (ha)</label>
              <input type="number" step="0.1" min="0.1" className="input"
                value={form.superficie_ha} onChange={e => set('superficie_ha', e.target.value)} />
              {perfilTipico && (
                <p className="text-xs text-gray-400 mt-1">Mediana en {dptoSel?.nombre}: {perfilTipico.sup_ha_mediana} ha</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">🌾 N° de cultivos</label>
              <input type="number" min="1" max="20" className="input"
                value={form.num_cultivos} onChange={e => set('num_cultivos', e.target.value)} />
              {perfilTipico && (
                <p className="text-xs text-gray-400 mt-1">Mediana: {perfilTipico.num_cultivos} cultivos</p>
              )}
            </div>
          </div>

          {/* Prácticas */}
          <div>
            <p className="text-sm font-medium text-gray-600 mb-2">🛠️ Prácticas y acceso a servicios</p>
            <div className="grid grid-cols-2 gap-2">
              {PRACTICAS.map(({ campo, icono, label }) => {
                const pctTipico = perfilTipico ? {
                  tiene_riego: perfilTipico.pct_riego,
                  recibio_asistencia_tecnica: perfilTipico.pct_asistencia,
                  recibio_capacitacion: perfilTipico.pct_capacit,
                  tiene_credito: perfilTipico.pct_credito,
                  usa_fertilizante_quimico: perfilTipico.pct_fertilizante,
                  usa_pesticida: perfilTipico.pct_pesticida,
                  usa_semilla_certificada: null,
                }[campo] : null

                return (
                  <label key={campo}
                    className={`flex items-start gap-2 text-sm px-3 py-2.5 rounded-xl border cursor-pointer transition ${
                      form[campo] ? 'border-cosecha-400 bg-cosecha-50 text-cosecha-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}>
                    <input type="checkbox" checked={form[campo]}
                      onChange={e => set(campo, e.target.checked)}
                      className="w-4 h-4 accent-cosecha-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span>{icono} {label}</span>
                      {pctTipico != null && (
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {Math.round(pctTipico * 100)}% de productores en tu dpto.
                        </p>
                      )}
                    </div>
                  </label>
                )
              })}
            </div>
          </div>

          <button type="submit" disabled={cargando || !form.departamento_ccdd}
            className="w-full bg-cosecha-600 hover:bg-cosecha-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50">
            {cargando ? 'Calculando…' : '🤖 Estimar mi riesgo de pérdida'}
          </button>
        </form>

        {/* Panel de resultado */}
        <div className="space-y-4">

          {/* Riesgo promedio del departamento */}
          {dptoSel && (
            <div className="card p-5">
              <p className="seccion-titulo mb-2">Riesgo promedio en {dptoSel.nombre}</p>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-extrabold" style={{ color: colorDeProb(dptoSel.prob_media) }}>
                  {pct(dptoSel.prob_media, 0)}
                </span>
                <div className="flex-1">
                  <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${dptoSel.prob_media * 100}%`, background: colorDeProb(dptoSel.prob_media) }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Probabilidad media de pérdida según el modelo (ENA 2022)</p>
                </div>
              </div>
            </div>
          )}

          {/* Resultado del simulador */}
          <div className="card p-6 flex flex-col justify-center min-h-[300px]">
            {error && <p className="text-amber-700 text-center">⚠️ {error}</p>}
            {!resultado && !error && (
              <div className="text-center text-gray-300">
                <div className="text-6xl mb-3">🤖</div>
                <p className="text-gray-500 text-sm">
                  {form.departamento_ccdd
                    ? 'Ajusta tu perfil y presiona Estimar riesgo'
                    : 'Selecciona tu departamento para empezar'}
                </p>
              </div>
            )}
            {resultado && (
              <div className="text-center space-y-4">
                <Gauge resultado={resultado} />

                {/* Comparativa con el promedio del departamento */}
                {dptoSel && (
                  <div className="bg-gray-50 rounded-xl p-4 text-sm">
                    <p className="font-semibold text-gray-700 mb-2">Tu perfil vs promedio del departamento</p>
                    <div className="flex items-center justify-around">
                      <div className="text-center">
                        <p className="text-2xl font-extrabold" style={{ color: colorDeProb(resultado.probabilidad_perdida) }}>
                          {pct(resultado.probabilidad_perdida, 0)}
                        </p>
                        <p className="text-xs text-gray-500">Tu estimación</p>
                      </div>
                      <div className="text-2xl text-gray-300">vs</div>
                      <div className="text-center">
                        <p className="text-2xl font-extrabold" style={{ color: colorDeProb(dptoSel.prob_media) }}>
                          {pct(dptoSel.prob_media, 0)}
                        </p>
                        <p className="text-xs text-gray-500">Promedio {dptoSel.nombre}</p>
                      </div>
                    </div>
                    {resultado.probabilidad_perdida > dptoSel.prob_media + 0.05 && (
                      <p className="text-xs text-red-600 mt-2 text-center">
                        ⚠️ Tu riesgo es mayor que el promedio del departamento.
                      </p>
                    )}
                    {resultado.probabilidad_perdida < dptoSel.prob_media - 0.05 && (
                      <p className="text-xs text-green-600 mt-2 text-center">
                        ✅ Tu perfil tiene menor riesgo que el promedio del departamento.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tip: qué mejorar */}
          {resultado && resultado.nivel_riesgo !== 'Bajo' && (
            <div className="card p-4 border-amber-200 bg-amber-50">
              <p className="text-sm font-semibold text-amber-800 mb-2">💡 ¿Cómo reducir tu riesgo?</p>
              <ul className="text-xs text-amber-700 space-y-1">
                {!form.tiene_riego             && <li>· Acceder a riego puede reducir la vulnerabilidad ante sequía</li>}
                {!form.recibio_asistencia_tecnica && <li>· La asistencia técnica mejora las prácticas de manejo</li>}
                {!form.usa_semilla_certificada  && <li>· La semilla certificada reduce el riesgo de pérdida por plaga</li>}
                {!form.tiene_credito            && <li>· El crédito permite recuperarse más rápido ante una pérdida</li>}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Gauge({ resultado }) {
  const p = resultado.probabilidad_perdida
  const color = colorDeProb(p)
  const r = 80
  const circ = Math.PI * r
  const offset = circ * (1 - p)
  return (
    <div>
      <svg viewBox="0 0 200 120" className="w-56 mx-auto">
        <path d="M 20 110 A 80 80 0 0 1 180 110" fill="none" stroke="#eef0ec" strokeWidth="16" strokeLinecap="round" />
        <path d="M 20 110 A 80 80 0 0 1 180 110" fill="none" stroke={color} strokeWidth="16"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
        <text x="100" y="95" textAnchor="middle" className="fill-gray-800" style={{ fontSize: 32, fontWeight: 800 }}>
          {pct(p, 0)}
        </text>
      </svg>
      <div className="flex justify-center mb-2"><NivelBadge nivel={resultado.nivel_riesgo} /></div>
      <p className="text-sm text-gray-600 max-w-xs mx-auto text-center">{resultado.interpretacion}</p>
    </div>
  )
}
