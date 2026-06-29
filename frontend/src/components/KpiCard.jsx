export default function KpiCard({ titulo, valor, subtitulo, icono, acento = 'cosecha' }) {
  const acentos = {
    cosecha: 'bg-cosecha-50 text-cosecha-600',
    rojo: 'bg-red-50 text-red-600',
    ambar: 'bg-amber-50 text-amber-600',
    tierra: 'bg-tierra-100 text-tierra-600',
  }
  return (
    <div className="card card-h p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 font-medium">{titulo}</p>
          <p className="text-3xl font-extrabold mt-1 text-gray-800">{valor}</p>
          {subtitulo && <p className="text-xs text-gray-400 mt-1">{subtitulo}</p>}
        </div>
        {icono && (
          <span className={`text-xl w-11 h-11 grid place-items-center rounded-xl ${acentos[acento]}`}>
            {icono}
          </span>
        )}
      </div>
    </div>
  )
}
