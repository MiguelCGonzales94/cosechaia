import { NavLink } from 'react-router-dom'
import { useState } from 'react'

const enlaces = [
  { to: '/',          label: 'Alertas',         end: true },
  { to: '/sembrar',   label: 'Sembrar con ENA' },
  { to: '/ena',       label: '¿Qué dice la ENA?' },
  { to: '/casos',     label: 'Casos de éxito' },
  { to: '/datos',     label: 'Datos abiertos' },
  { to: '/suscriptores', label: 'Suscriptores' },
  { to: '/configuracion', label: 'Configuración' },
]

export default function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  return (
    <nav className="bg-hero-cosecha text-white shadow-lg sticky top-0 z-[1000]">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">

          {/* Logo */}
          <NavLink to="/" className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xl drop-shadow">🌾</span>
            <div className="leading-tight">
              <div className="font-extrabold text-base tracking-tight">CosechaIA</div>
              <div className="text-[9px] text-cosecha-200 uppercase tracking-widest hidden sm:block">
                Riesgo de pérdida de cosecha
              </div>
            </div>
          </NavLink>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-0.5">
            {enlaces.map((e) => (
              <NavLink
                key={e.to}
                to={e.to}
                end={e.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-cosecha-700 shadow'
                      : 'text-white/85 hover:bg-white/15 hover:text-white'
                  }`
                }
              >
                {e.label}
              </NavLink>
            ))}
          </div>

          {/* Mobile hamburger */}
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-white/15 transition"
            onClick={() => setMenuAbierto(o => !o)}
            aria-label="Menú">
            <div className="space-y-1.5">
              <span className={`block w-5 h-0.5 bg-white transition-transform ${menuAbierto ? 'rotate-45 translate-y-2' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white transition-opacity ${menuAbierto ? 'opacity-0' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white transition-transform ${menuAbierto ? '-rotate-45 -translate-y-2' : ''}`} />
            </div>
          </button>
        </div>

        {/* Mobile menu desplegable */}
        {menuAbierto && (
          <div className="lg:hidden pb-3 pt-1 flex flex-col gap-1">
            {enlaces.map((e) => (
              <NavLink
                key={e.to}
                to={e.to}
                end={e.end}
                onClick={() => setMenuAbierto(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                    isActive
                      ? 'bg-white text-cosecha-700'
                      : 'text-white/90 hover:bg-white/15'
                  }`
                }
              >
                {e.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    </nav>
  )
}
