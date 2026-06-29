import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts'
import { api } from '../api/client.js'

const MAX_BARRA = 900  // para normalizar las barras de causas

export default function QueDiceLaEna() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.enaComparativa().then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="card p-5 bg-amber-50 border-amber-200 text-amber-800">⚠️ {error}</p>
  if (!data) return <p className="text-gray-400 animate-pulse">Cargando…</p>

  const datosCausas = data.causas.map((c) => ({
    nombre: `${c.emoji} ${c.causa}`,
    '2019': c.v2019,
    '2022': c.v2022,
    tendencia: c.tendencia,
  }))

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <header>
        <h1 className="text-2xl font-extrabold text-gray-800">¿Qué dice la ENA?</h1>
        <p className="text-gray-500 mt-1">
          La Encuesta Nacional Agropecuaria (INEI) es la fuente de datos oficial que usamos para
          entrenar y validar CosechaIA. Aquí están los datos reales de 2019 y 2022.
        </p>
      </header>

      {/* ── ¿Qué es la ENA? ── */}
      <div className="card p-6">
        <p className="seccion-titulo mb-2">¿Qué es la ENA?</p>
        <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
          La <strong>Encuesta Nacional Agropecuaria</strong> es un estudio oficial del INEI que
          recoge cada año información de miles de agricultores peruanos: qué cultivan, cuánta tierra
          tienen, si usan riego, semillas certificadas, reciben asistencia técnica y — lo más
          importante para CosechaIA — si perdieron su cosecha y por qué causa.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { v: '29,555', l: 'Productores ENA 2019' },
            { v: '30,293', l: 'Productores ENA 2022' },
            { v: '1,380',  l: 'Pérdidas reportadas 2019' },
            { v: '1,603',  l: 'Pérdidas reportadas 2022' },
          ].map((k) => (
            <div key={k.l} className="bg-cosecha-50 rounded-xl p-3 text-center">
              <p className="text-xl font-extrabold text-cosecha-700">{k.v}</p>
              <p className="text-[11px] text-cosecha-600 mt-0.5">{k.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tasa de pérdida ── */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="card p-6">
          <p className="seccion-titulo mb-3">Tasa de pérdida de cosecha</p>
          <div className="flex items-end gap-6 justify-center py-4">
            <div className="text-center">
              <div className="text-5xl font-extrabold text-amber-500">4.7%</div>
              <p className="text-sm text-gray-500 mt-1">ENA 2019</p>
              <p className="text-xs text-gray-400">1,380 UAs afectadas</p>
            </div>
            <div className="text-3xl text-red-400 mb-4">→</div>
            <div className="text-center">
              <div className="text-5xl font-extrabold text-red-600">5.3%</div>
              <p className="text-sm text-gray-500 mt-1">ENA 2022</p>
              <p className="text-xs text-gray-400">1,603 UAs afectadas</p>
            </div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
            <p className="text-sm font-semibold text-red-700">
              ↑ +16% más agricultores perdieron su cosecha en 2022 respecto a 2019
            </p>
          </div>
        </div>

        {/* Hallazgo clave */}
        <div className="card p-6 flex flex-col justify-between">
          <p className="seccion-titulo mb-3">Hallazgo clave</p>
          <div className="bg-red-50 border-l-4 border-red-500 rounded-r-xl p-4 flex-1">
            <p className="text-3xl font-extrabold text-red-600 mb-2">+131%</p>
            <p className="text-sm font-semibold text-gray-800 mb-1">
              Pérdidas por helada entre 2019 y 2022
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">{data.hallazgo}</p>
          </div>
          <p className="text-[11px] text-gray-400 mt-3">
            Este hallazgo justifica el sistema de alerta temprana de CosechaIA.
          </p>
        </div>
      </div>

      {/* ── Causas comparativa ── */}
      <div className="card p-6">
        <p className="seccion-titulo mb-1">Causas de pérdida de cosecha</p>
        <h2 className="font-bold text-gray-800 mb-4">ENA 2019 vs ENA 2022 — UAs afectadas por causa</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={datosCausas} margin={{ left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="nombre" tick={{ fontSize: 11 }} interval={0} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="2019" fill="#93c5a5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="2022" fill="#2e7d32" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>

        {/* Tarjetas de tendencia */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
          {data.causas.map((c) => {
            const pct2019 = c.v2019
            const pct2022 = c.v2022
            const cambio = ((pct2022 - pct2019) / pct2019 * 100).toFixed(0)
            const sube = c.tendencia === 'sube'
            const baja = c.tendencia === 'baja'
            return (
              <div key={c.causa} className={`rounded-xl p-3 border ${
                sube ? 'bg-red-50 border-red-200' :
                baja ? 'bg-green-50 border-green-200' :
                'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-gray-800">{c.emoji} {c.causa}</span>
                  <span className={`text-xs font-bold ${sube ? 'text-red-600' : baja ? 'text-green-600' : 'text-gray-500'}`}>
                    {sube ? `↑ +${cambio}%` : baja ? `↓ ${cambio}%` : '≈ estable'}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{pct2019} → {pct2022} UAs</p>
              </div>
            )
          })}
        </div>
        <p className="text-[11px] text-gray-400 mt-3">
          Fuente: ENA 2019 y ENA 2022 — INEI. Una UA puede reportar más de una causa de pérdida.
        </p>
      </div>

      {/* ── Por qué usamos la ENA ── */}
      <div className="card p-6">
        <p className="seccion-titulo mb-3">¿Por qué la ENA es la base de CosechaIA?</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icono: '🏛️', titulo: 'Fuente oficial', desc: 'Producida por el INEI, la institución estadística del Estado peruano. Datos confiables y representativos a nivel nacional.' },
            { icono: '🌾', titulo: 'Diseñada para agricultores', desc: 'Recoge variables clave: tipo de cultivo, acceso a riego, uso de semillas, asistencia técnica y pérdidas reportadas.' },
            { icono: '🔓', titulo: 'Datos abiertos', desc: 'Disponible gratuitamente en el portal del INEI. CosechaIA transforma estos datos públicos en alertas preventivas.' },
          ].map((item) => (
            <div key={item.titulo} className="flex gap-3">
              <span className="text-2xl flex-shrink-0">{item.icono}</span>
              <div>
                <p className="text-sm font-semibold text-gray-800 mb-1">{item.titulo}</p>
                <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
