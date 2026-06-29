// Utilidades compartidas para clasificar y colorear el riesgo de pérdida.

export function nivelDeProb(p) {
  if (p >= 0.6) return 'Alto'
  if (p >= 0.3) return 'Medio'
  return 'Bajo'
}

// Escala de color graduada según probabilidad de pérdida (0 a 1).
export function colorDeProb(p) {
  if (p >= 0.7) return '#991b1b'
  if (p >= 0.6) return '#dc2626'
  if (p >= 0.5) return '#ea580c'
  if (p >= 0.4) return '#f59e0b'
  if (p >= 0.3) return '#eab308'
  if (p >= 0.2) return '#84cc16'
  return '#16a34a'
}

export const COLOR_NIVEL = {
  Alto: '#dc2626',
  Medio: '#f59e0b',
  Bajo: '#16a34a',
}

export function pct(x, dec = 1) {
  return `${(x * 100).toFixed(dec)}%`
}
