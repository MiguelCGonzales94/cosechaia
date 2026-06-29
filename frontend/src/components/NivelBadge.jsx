const ESTILOS = {
  Alto:  'bg-red-100 text-red-800 border-red-300',
  Medio: 'bg-amber-100 text-amber-800 border-amber-300',
  Bajo:  'bg-green-100 text-green-800 border-green-300',
}

export default function NivelBadge({ nivel }) {
  const estilo = ESTILOS[nivel] || 'bg-gray-100 text-gray-700 border-gray-300'
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold border ${estilo}`}>
      {nivel}
    </span>
  )
}
