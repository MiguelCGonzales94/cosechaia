import { colorDeProb } from '../lib/riesgo.js'

const TRAMOS = [
  { p: 0.7, label: '≥ 70%' },
  { p: 0.6, label: '60–70%' },
  { p: 0.5, label: '50–60%' },
  { p: 0.4, label: '40–50%' },
  { p: 0.3, label: '30–40%' },
  { p: 0.2, label: '20–30%' },
  { p: 0.1, label: '< 20%' },
]

export default function LeyendaMapa() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-600">
      <span className="font-semibold text-gray-700">Riesgo medio:</span>
      {TRAMOS.map((t) => (
        <span key={t.label} className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm inline-block"
            style={{ backgroundColor: colorDeProb(t.p) }} />
          {t.label}
        </span>
      ))}
    </div>
  )
}
