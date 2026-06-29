import { useMemo } from 'react'
import { MapContainer, GeoJSON, TileLayer } from 'react-leaflet'
import geoPeru from '../data/peru_departamentos.json'
import { colorDeProb, nivelDeProb, pct } from '../lib/riesgo.js'

// Mapa coroplético del Perú: colorea cada departamento por su probabilidad
// media de pérdida estimada por el modelo.
export default function MapaPeru({ datos, onSeleccion }) {
  // Índice nombre_departamento → registro de riesgo
  const indice = useMemo(() => {
    const m = {}
    for (const d of datos) m[d.departamento.toUpperCase()] = d
    return m
  }, [datos])

  const estilo = (feature) => {
    const reg = indice[feature.properties.NOMBDEP?.toUpperCase()]
    return {
      fillColor: reg ? colorDeProb(reg.prob_media) : '#e5e7eb',
      weight: 1,
      color: '#ffffff',
      fillOpacity: 0.85,
    }
  }

  const porFeature = (feature, layer) => {
    const reg = indice[feature.properties.NOMBDEP?.toUpperCase()]
    const nombre = feature.properties.NOMBDEP
    if (reg) {
      layer.bindTooltip(
        `<div style="font-weight:600">${nombre}</div>
         <div>Riesgo medio: <b>${pct(reg.prob_media)}</b> · ${nivelDeProb(reg.prob_media)}</div>
         <div>${reg.total_unidades.toLocaleString()} UAs · ${pct(reg.pct_riesgo_alto, 0)} en riesgo alto</div>`,
        { sticky: true }
      )
    } else {
      layer.bindTooltip(`<b>${nombre}</b><br/>Sin datos`, { sticky: true })
    }
    layer.on({
      mouseover: (e) => e.target.setStyle({ weight: 2.5, color: '#1f2937', fillOpacity: 0.95 }),
      mouseout: (e) => e.target.setStyle({ weight: 1, color: '#ffffff', fillOpacity: 0.85 }),
      click: () => reg && onSeleccion?.(reg),
    })
  }

  return (
    <MapContainer
      center={[-9.2, -74.5]}
      zoom={5}
      scrollWheelZoom={false}
      style={{ height: '100%', width: '100%' }}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
        opacity={0.5}
      />
      <GeoJSON
        data={geoPeru}
        style={estilo}
        onEachFeature={porFeature}
        key={datos.length}
      />
    </MapContainer>
  )
}
