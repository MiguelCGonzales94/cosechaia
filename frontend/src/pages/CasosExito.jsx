import heroCasos  from '../assets/casos/climate-info-1.jpg'
import imgRwanda  from '../assets/casos/vietnam.jpg'
import imgVietnam from '../assets/casos/rwanda.jpg'
import imgKirg    from '../assets/casos/kirguistan.png'

const CASOS = [
  {
    pais: 'Ruanda 🇷🇼',
    titulo: 'Agricultura climáticamente inteligente',
    imagen: imgRwanda,
    credito: '© IFAD / Simona Siad',
    protagonista: 'Grace Mukamana',
    cultivos: 'Maíz, frijoles y café',
    resumen:
      'Durante varios años, los cultivos de Grace se vieron afectados por la inestabilidad del clima. Cuando el proyecto de apoyo agrícola del FIDA introdujo los servicios climáticos en su aldea, Grace no dejó pasar la oportunidad.',
    logro:
      'El rendimiento de sus cosechas se duplicó. Ahora puede alimentar a su familia y enviar a sus hijos a la escuela.',
    como:
      'Recibe capacitación para interpretar tendencias climáticas del pasado y recibe alertas meteorológicas por mensaje de texto para tomar decisiones en su explotación.',
    icono: '📱',
  },
  {
    pais: 'Vietnam 🇻🇳',
    titulo: 'Adaptación al cambio climático en el Delta del Mekong',
    imagen: imgVietnam,
    credito: '© IFAD',
    protagonista: 'Le Hoang Ro',
    cultivos: 'Arroz',
    resumen:
      'Los legendarios arrozales del Delta del Mekong están cada vez más amenazados por la subida del nivel del mar. El agua salada se mezcla con las fuentes de agua dulce, poniendo en riesgo las cosechas.',
    logro:
      'Con datos de salinidad en tiempo real desde su teléfono, Le puede proteger sus arrozales cerrando las tuberías de drenaje antes de que el agua salada entre en su explotación.',
    como:
      'Una red de boyas de control proporciona datos localizados sobre niveles de salinidad. Los agricultores reciben alertas y actúan antes de que el daño sea irreversible.',
    icono: '🌾',
  },
  {
    pais: 'Kirguistán 🇰🇬',
    titulo: 'Sistemas de alerta temprana en pastos de montaña',
    imagen: imgKirg,
    credito: '© IFAD',
    protagonista: 'Karybek Karabaev',
    cultivos: 'Ganadería extensiva',
    resumen:
      'En los remotos pastos de montaña de Kirguistán, los pastores son especialmente vulnerables al granizo y las fuertes nevadas. Llegar tarde a un aviso puede significar la pérdida del rebaño completo.',
    logro:
      'Desde 2019 se han emitido alertas para 11 peligros meteorológicos con 10 días de antelación. Los pastores de las regiones más remotas ahora planifican sus rutas antes de que llegue el temporal.',
    como:
      'Karybek dirige un grupo comunitario que evalúa los riesgos y llama por teléfono a los pastores para ayudarles a planificar. La información llega incluso sin conexión a internet.',
    icono: '🏔️',
  },
]

const STATS = [
  { valor: '2x', desc: 'Aumento en rendimiento de cosechas (Rwanda)' },
  { valor: '10 días', desc: 'De anticipación en alertas (Kirguistán)' },
  { valor: '11', desc: 'Tipos de peligros meteorológicos monitoreados' },
  { valor: '92', desc: 'Países donde actúa el FIDA apoyando agricultores' },
]

export default function CasosExito() {
  return (
    <div className="space-y-8">

      {/* Hero */}
      <div className="rounded-3xl overflow-hidden relative min-h-[200px] flex items-end p-8 shadow-cardhover">
        <img src={heroCasos} alt="Agricultura y cambio climático"
          className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(100deg,rgba(10,40,20,.95) 0%,rgba(20,70,30,.80) 50%,rgba(40,100,50,.20) 100%)' }} />
        <div className="relative w-full">
          <p className="text-cosecha-200 text-xs font-semibold uppercase tracking-widest mb-1">
            Fuente: FIDA — Fondo Internacional de Desarrollo Agrícola
          </p>
          <h1 className="text-white text-3xl font-extrabold mb-2 leading-tight max-w-2xl">
            Los sistemas de alerta temprana ayudan a los pequeños agricultores
          </h1>
          <p className="text-white/80 text-sm max-w-xl">
            Debido al cambio climático, los fenómenos meteorológicos extremos son cada vez más intensos y frecuentes.
            Las alertas precisas dan a los agricultores tiempo precioso para proteger sus productos y prepararse para el desastre.
          </p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map((s, i) => (
          <div key={i} className="card p-5 text-center">
            <p className="text-3xl font-extrabold text-cosecha-600">{s.valor}</p>
            <p className="text-xs text-gray-500 mt-1">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* Contexto global */}
      <div className="card p-6 border-l-4 border-cosecha-400 bg-cosecha-50">
        <p className="text-cosecha-800 text-sm leading-relaxed">
          <span className="font-bold text-base">Solo el 50% de los países menos desarrollados</span> dispone de sistemas
          de alerta temprana de peligros múltiples. Sin embargo, es en estos países —en primera línea del cambio
          climático— donde más se necesitan. El FIDA está cambiando esta situación proporcionando a la población
          rural acceso a información oportuna y precisa sobre el clima.
        </p>
      </div>

      {/* Casos */}
      <div>
        <h2 className="text-xl font-extrabold text-gray-800 mb-4">Historias de éxito en el mundo</h2>
        <div className="space-y-6">
          {CASOS.map((c, i) => (
            <div key={i} className="card overflow-hidden">
              <div className={`grid lg:grid-cols-2 ${i % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                {/* Imagen */}
                <div className="relative h-64 lg:h-auto">
                  <img src={c.imagen} alt={c.pais}
                    className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute bottom-2 right-2 text-[10px] text-white/70 bg-black/40 px-2 py-0.5 rounded">
                    {c.credito}
                  </div>
                  <div className="absolute top-3 left-3 bg-white/90 rounded-full px-3 py-1 text-sm font-bold text-gray-800">
                    {c.pais}
                  </div>
                </div>

                {/* Contenido */}
                <div className="p-6 space-y-4">
                  <div>
                    <span className="text-2xl">{c.icono}</span>
                    <h3 className="text-lg font-extrabold text-gray-800 mt-1">{c.titulo}</h3>
                    <p className="text-xs text-cosecha-600 font-semibold mt-0.5">
                      🧑‍🌾 {c.protagonista} · 🌱 {c.cultivos}
                    </p>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed">{c.resumen}</p>

                  <div className="bg-cosecha-50 border border-cosecha-200 rounded-xl p-3">
                    <p className="text-xs font-semibold text-cosecha-700 mb-1">📲 Cómo funciona el sistema:</p>
                    <p className="text-xs text-gray-600">{c.como}</p>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                    <p className="text-xs font-semibold text-green-700 mb-1">✅ Resultado:</p>
                    <p className="text-sm text-green-800 font-medium">{c.logro}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lecciones aprendidas */}
      <div className="card p-6">
        <h2 className="text-lg font-extrabold text-gray-800 mb-4">
          💡 Lecciones aprendidas — FIDA
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            {
              icono: '🤝',
              titulo: 'Colaboración entre actores',
              texto: 'La eficacia depende de que científicos, agentes de extensión rural y responsables de políticas compartan datos y elaboren avisos comprensibles para la población rural.',
            },
            {
              icono: '👥',
              titulo: 'Participación de la comunidad',
              texto: 'Los agricultores y las comunidades, especialmente las mujeres, deben participar en el diseño de sistemas que respondan a sus necesidades reales.',
            },
            {
              icono: '📚',
              titulo: 'Capacitación continua',
              texto: 'La formación es esencial para producir, comprender, transmitir y utilizar los datos climáticos con eficacia en la toma de decisiones del agricultor.',
            },
          ].map((l, i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-4">
              <span className="text-2xl">{l.icono}</span>
              <p className="font-semibold text-gray-800 mt-2 mb-1">{l.titulo}</p>
              <p className="text-xs text-gray-600 leading-relaxed">{l.texto}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Relevancia para CosechaIA */}
      <div className="card p-6 border-2 border-cosecha-300 bg-cosecha-50">
        <h2 className="text-lg font-extrabold text-cosecha-800 mb-3">
          🌾 ¿Por qué CosechaIA aplica estas lecciones?
        </h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-cosecha-700">
          <div className="flex gap-3">
            <span className="text-xl flex-shrink-0">📊</span>
            <p><b>Datos reales ENA 2019 y 2022 (INEI)</b> — igual que los sistemas FIDA, usamos datos de campo de los propios agricultores peruanos para personalizar cada alerta.</p>
          </div>
          <div className="flex gap-3">
            <span className="text-xl flex-shrink-0">📱</span>
            <p><b>Alertas por WhatsApp</b> — llegamos al agricultor en el canal que ya usa, sin necesidad de aplicaciones adicionales, igual que Rwanda y Kirguistán.</p>
          </div>
          <div className="flex gap-3">
            <span className="text-xl flex-shrink-0">🗓️</span>
            <p><b>Alertas en temporada</b> — solo avisamos cuando el agricultor está en época de siembra o cosecha, para que la alerta sea accionable y no ruido.</p>
          </div>
          <div className="flex gap-3">
            <span className="text-xl flex-shrink-0">🏔️</span>
            <p><b>Enfoque en pequeños productores</b> — CosechaIA está diseñado para los 30,000+ productores de la ENA 2022, con especial foco en la sierra peruana.</p>
          </div>
        </div>
        <p className="text-xs text-cosecha-500 mt-4">
          Fuente: IFAD/FIDA — "Los sistemas de alerta temprana ayudan a los pequeños agricultores a prepararse para el cambio climático" ·
          <a href="https://www.ifad.org/es/w/voces-rurales/los-sistemas-de-alerta-temprana-ayudan-a-los-pequenos-agricultores-a-prepararse-para-el-cambio-climatico"
            target="_blank" rel="noreferrer" className="underline ml-1">Ver artículo original</a>
        </p>
      </div>

    </div>
  )
}
