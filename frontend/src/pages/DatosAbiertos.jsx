import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts'

const COLORES = ['#dc2626','#f59e0b','#16a34a','#2563eb','#9333ea','#0891b2','#65a30d']

export default function DatosAbiertos() {
  const [data, setData]       = useState(null)
  const [cargando, setCargando] = useState(true)
  const [tab, setTab]         = useState('pipeline')

  useEffect(() => {
    api.datosAbiertos()
      .then(setData)
      .catch(() => {})
      .finally(() => setCargando(false))
  }, [])

  if (cargando) return <p className="text-gray-400 animate-pulse text-center py-20">Cargando datos…</p>
  if (!data)    return <p className="text-amber-600 text-center py-20">⚠️ No se pudieron cargar los datos</p>

  const { resumen_general, pipeline, tasa_perdida_por_dpto, causas_perdida, cultivos_presencia, features_modelo } = data

  const TABS = [
    { id: 'pipeline',  label: '🔄 Pipeline de datos' },
    { id: 'perdidas',  label: '📊 Análisis de pérdidas' },
    { id: 'cultivos',  label: '🌱 Presencia de cultivos' },
    { id: 'features',  label: '🤖 Features del modelo' },
  ]

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-800">Datos Abiertos</h1>
        <p className="text-gray-500 text-sm mt-1">
          Pipeline completo de procesamiento de la ENA 2019 y 2022 (INEI) para el modelo predictivo de CosechaIA.
        </p>
      </div>

      {/* KPIs generales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { valor: resumen_general.total_uas_2022.toLocaleString('es-PE'), label: 'Unidades agropecuarias (ENA 2022)', color: 'text-cosecha-600' },
          { valor: resumen_general.con_perdida.toLocaleString('es-PE'),    label: 'UAs con pérdida reportada', color: 'text-red-600' },
          { valor: `${resumen_general.tasa_perdida_pct}%`,                 label: 'Tasa de pérdida (variable objetivo)', color: 'text-amber-600' },
          { valor: resumen_general.departamentos,                          label: 'Departamentos cubiertos', color: 'text-blue-600' },
        ].map((k, i) => (
          <div key={i} className="card p-5">
            <p className={`text-3xl font-extrabold ${k.color}`}>{k.valor}</p>
            <p className="text-xs text-gray-500 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Fuentes de datos */}
      <div className="card p-5">
        <p className="seccion-titulo mb-3">📂 Fuentes de datos utilizadas</p>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { icono: '📋', nombre: 'ENA 2022 (INEI)', desc: 'Encuesta Nacional Agropecuaria 2022. Módulos: Cap100 (características UA), Cap200 (cultivos cosechados/sembrados), Módulo de pérdidas.', registros: '30,293 UAs', color: 'border-cosecha-300 bg-cosecha-50' },
            { icono: '📋', nombre: 'ENA 2019 (INEI)', desc: 'Misma estructura que 2022. Usada para validar tendencias de siembra/cosecha y ampliar la cobertura de cultivos por departamento.', registros: '122,705 UAs', color: 'border-blue-300 bg-blue-50' },
            { icono: '🌤️', nombre: 'Open-Meteo', desc: 'API de pronóstico y archivo histórico meteorológico (GFS/ECMWF). Proxy de SENAMHI para datos de temperatura y precipitación departamental.', registros: '25 dptos × 12 meses', color: 'border-amber-300 bg-amber-50' },
          ].map((f, i) => (
            <div key={i} className={`rounded-xl border-2 p-4 ${f.color}`}>
              <p className="text-2xl mb-1">{f.icono}</p>
              <p className="font-bold text-gray-800">{f.nombre}</p>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">{f.desc}</p>
              <p className="text-xs font-semibold text-gray-700 mt-2">📊 {f.registros}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap border-b border-gray-200 pb-0">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-semibold rounded-t-lg border-b-2 transition ${
              tab === t.id
                ? 'border-cosecha-500 text-cosecha-700 bg-cosecha-50'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Pipeline */}
      {tab === 'pipeline' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Pasos aplicados para construir el dataset maestro desde los archivos crudos de la ENA.</p>
          <div className="space-y-3">
            {pipeline.map((p, i) => (
              <div key={i} className="flex items-start gap-4 card p-4">
                <div className="w-9 h-9 rounded-full bg-cosecha-600 text-white flex items-center justify-center font-extrabold text-sm flex-shrink-0">
                  {p.paso}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">{p.nombre}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{p.descripcion}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-cosecha-600">{p.registros.toLocaleString('es-PE')}</p>
                  <p className="text-xs text-gray-400">registros</p>
                </div>
              </div>
            ))}
          </div>

          {/* Variable objetivo */}
          <div className="card p-5 border-2 border-amber-300 bg-amber-50">
            <p className="font-bold text-amber-800 mb-2">🎯 Variable objetivo: <code className="bg-amber-200 px-1 rounded">tuvo_perdida</code></p>
            <p className="text-sm text-amber-700">
              Valor <b>1</b> si la unidad agropecuaria reportó pérdida total de al menos un cultivo en la campaña agrícola.
              Se construye cruzando el módulo de características (Cap100) con el módulo de pérdidas mediante la clave
              <code className="bg-amber-200 px-1 rounded mx-1">CONGLOMERADO + NSELUA + UA</code>.
            </p>
            <div className="flex gap-6 mt-3 text-sm">
              <div className="text-center">
                <p className="text-2xl font-extrabold text-red-600">{resumen_general.con_perdida.toLocaleString('es-PE')}</p>
                <p className="text-xs text-gray-600">tuvo_perdida = 1</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-extrabold text-green-600">{resumen_general.sin_perdida.toLocaleString('es-PE')}</p>
                <p className="text-xs text-gray-600">tuvo_perdida = 0</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-extrabold text-amber-600">1:18</p>
                <p className="text-xs text-gray-600">Desbalance de clases</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Pérdidas */}
      {tab === 'perdidas' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Pérdidas por departamento */}
            <div className="card p-5">
              <p className="seccion-titulo mb-3">Tasa de pérdida por departamento (ENA 2022)</p>
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={tasa_perdida_por_dpto} layout="vertical" margin={{ left: 80, right: 20 }}>
                  <XAxis type="number" tickFormatter={v => `${v}%`} domain={[0, 25]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="departamento" tick={{ fontSize: 10 }} width={80} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Tasa de pérdida']} />
                  <Bar dataKey="tasa" radius={[0, 4, 4, 0]}>
                    {tasa_perdida_por_dpto.map((e, i) => (
                      <Cell key={i} fill={e.tasa >= 10 ? '#dc2626' : e.tasa >= 5 ? '#f59e0b' : '#16a34a'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Causas de pérdida */}
            <div className="card p-5">
              <p className="seccion-titulo mb-3">Causas de pérdida reportadas</p>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={causas_perdida} dataKey="casos" nameKey="causa"
                    cx="50%" cy="50%" outerRadius={100} label={({ causa, percent }) => `${causa} ${(percent*100).toFixed(0)}%`}
                    labelLine={false}>
                    {causas_perdida.map((_, i) => <Cell key={i} fill={COLORES[i % COLORES.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [v.toLocaleString('es-PE'), 'Casos']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-1 mt-2">
                {causas_perdida.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: COLORES[i % COLORES.length] }} />
                    {c.causa}: <b>{c.casos.toLocaleString('es-PE')}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tabla detalle por departamento */}
          <div className="card p-5">
            <p className="seccion-titulo mb-3">Detalle por departamento</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500 border-b border-gray-100 text-xs">
                  <tr>
                    <th className="py-2 pr-4">Departamento</th>
                    <th className="text-right pr-4">Total UAs</th>
                    <th className="text-right pr-4">Con pérdida</th>
                    <th className="text-right pr-4">Sin pérdida</th>
                    <th className="text-right">Tasa</th>
                  </tr>
                </thead>
                <tbody>
                  {tasa_perdida_por_dpto.map((d, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-1.5 pr-4 font-medium text-gray-800">{d.departamento}</td>
                      <td className="text-right pr-4 text-gray-600">{d.total.toLocaleString('es-PE')}</td>
                      <td className="text-right pr-4 text-red-600 font-semibold">{d.con_perdida.toLocaleString('es-PE')}</td>
                      <td className="text-right pr-4 text-green-600">{d.sin_perdida.toLocaleString('es-PE')}</td>
                      <td className="text-right">
                        <span className={`font-bold ${d.tasa >= 10 ? 'text-red-600' : d.tasa >= 5 ? 'text-amber-600' : 'text-green-600'}`}>
                          {d.tasa}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Cultivos */}
      {tab === 'cultivos' && (
        <div className="space-y-5">
          <p className="text-sm text-gray-500">
            Productores estimados por cultivo en la ENA 2019 y 2022 (con factor de expansión INEI).
            Usado para validar meses de siembra y cosecha en las alertas.
          </p>
          <div className="card p-5">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={cultivos_presencia} margin={{ bottom: 60 }}>
                <XAxis dataKey="cultivo_id" angle={-35} textAnchor="end" tick={{ fontSize: 10 }} interval={0} />
                <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [v.toLocaleString('es-PE'), 'Agricultores estimados']} />
                <Legend verticalAlign="top" />
                <Bar dataKey="ena_2019" name="ENA 2019" fill="#2563eb" radius={[3,3,0,0]} />
                <Bar dataKey="ena_2022" name="ENA 2022" fill="#16a34a" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <p className="seccion-titulo mb-3">Tabla comparativa ENA 2019 vs 2022</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500 border-b border-gray-100 text-xs">
                  <tr>
                    <th className="py-2 pr-4">Cultivo</th>
                    <th className="text-right pr-4">Dptos.</th>
                    <th className="text-right pr-4">ENA 2019</th>
                    <th className="text-right pr-4">ENA 2022</th>
                    <th className="text-right">Tendencia</th>
                  </tr>
                </thead>
                <tbody>
                  {cultivos_presencia.map((c, i) => {
                    const cambio = c.ena_2019 > 0 ? ((c.ena_2022 - c.ena_2019) / c.ena_2019 * 100).toFixed(0) : null
                    return (
                      <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-1.5 pr-4 font-medium text-gray-800">{c.cultivo_id.replace(/_/g,' ')}</td>
                        <td className="text-right pr-4 text-gray-500">{c.dptos}</td>
                        <td className="text-right pr-4 text-blue-600">{c.ena_2019.toLocaleString('es-PE')}</td>
                        <td className="text-right pr-4 text-green-600">{c.ena_2022.toLocaleString('es-PE')}</td>
                        <td className="text-right">
                          {cambio !== null ? (
                            <span className={Number(cambio) >= 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                              {Number(cambio) >= 0 ? '↑' : '↓'} {Math.abs(cambio)}%
                            </span>
                          ) : <span className="text-xs text-gray-400">Solo 2022</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-3">* Valores expandidos con factor de expansión INEI. Variaciones grandes pueden reflejar diferencias de muestra entre encuestas.</p>
          </div>
        </div>
      )}

      {/* Tab: Features */}
      {tab === 'features' && (
        <div className="space-y-5">
          <p className="text-sm text-gray-500">
            Variables que entran al modelo XGBoost para predecir <code className="bg-gray-100 px-1 rounded">tuvo_perdida</code>.
            Todas provienen directamente de la ENA 2022 sin transformaciones externas.
          </p>
          <div className="card p-5">
            <div className="grid md:grid-cols-2 gap-3">
              {features_modelo.map((f, i) => (
                <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2">
                  <code className="text-xs text-cosecha-700 bg-cosecha-100 px-2 py-0.5 rounded font-mono flex-shrink-0">
                    {f.codigo}
                  </code>
                  <span className="text-sm text-gray-700">{f.nombre}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5 border-2 border-cosecha-200 bg-cosecha-50">
            <p className="font-bold text-cosecha-800 mb-3">⚙️ Configuración del modelo</p>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              {[
                { label: 'Algoritmo', valor: 'XGBoost (clasificación binaria)' },
                { label: 'Métrica principal', valor: 'AUC-ROC (no accuracy)' },
                { label: 'AUC-ROC validación cruzada', valor: '0.750 ± 0.010' },
                { label: 'Semilla aleatoria', valor: 'SEMILLA = 42' },
                { label: 'Desbalance de clases', valor: 'scale_pos_weight = 18' },
                { label: 'Validación', valor: '5-Fold Cross Validation' },
              ].map((m, i) => (
                <div key={i} className="bg-white rounded-lg p-3">
                  <p className="text-xs text-gray-500">{m.label}</p>
                  <p className="font-semibold text-cosecha-800 mt-0.5">{m.valor}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <p className="seccion-titulo mb-3">📊 Comparativa de modelos (ENA 2022)</p>
            <div className="space-y-2">
              {[
                { modelo: 'XGBoost', auc: 0.750, sd: 0.010, color: '#16a34a' },
                { modelo: 'Random Forest', auc: 0.734, sd: 0.014, color: '#2563eb' },
                { modelo: 'SVM', auc: 0.710, sd: 0.013, color: '#9333ea' },
                { modelo: 'Regresión Logística', auc: 0.697, sd: 0.007, color: '#f59e0b' },
              ].map((m, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700 w-40 flex-shrink-0">{m.modelo}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-5 relative overflow-hidden">
                    <div className="h-full rounded-full flex items-center justify-end pr-2"
                      style={{ width: `${(m.auc - 0.5) / 0.5 * 100}%`, background: m.color }}>
                    </div>
                  </div>
                  <span className="text-sm font-bold w-28 flex-shrink-0" style={{ color: m.color }}>
                    {m.auc.toFixed(3)} ± {m.sd.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-3">AUC-ROC — 5-Fold Cross Validation. Escala 0.5 (aleatorio) → 1.0 (perfecto).</p>
          </div>
        </div>
      )}

      {/* Footer fuente */}
      <div className="text-xs text-gray-400 text-center py-2">
        Datos: ENA 2019 y 2022 — INEI Perú · Clima: Open-Meteo · Modelo: XGBoost · CosechaIA — UTP 2026
      </div>
    </div>
  )
}
