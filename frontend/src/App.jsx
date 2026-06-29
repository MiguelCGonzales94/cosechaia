import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import SembrarEna from './pages/SembrarEna.jsx'
import Simulador from './pages/Simulador.jsx'
import Suscriptores from './pages/Suscriptores.jsx'
import Configuracion from './pages/Configuracion.jsx'
import QueDiceLaEna from './pages/QueDiceLaEna.jsx'
import CasosExito from './pages/CasosExito.jsx'
import DatosAbiertos from './pages/DatosAbiertos.jsx'

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/sembrar" element={<SembrarEna />} />
          <Route path="/simulador" element={<Simulador />} />
          <Route path="/ena" element={<QueDiceLaEna />} />
          <Route path="/casos" element={<CasosExito />} />
          <Route path="/datos" element={<DatosAbiertos />} />
          <Route path="/suscriptores" element={<Suscriptores />} />
          <Route path="/configuracion" element={<Configuracion />} />
        </Routes>
      </main>
      <footer className="text-center text-xs text-gray-400 py-6 border-t border-gray-100 bg-white">
        CosechaIA · Modelo predictivo de riesgo de pérdida de cosecha · ENA 2022 + SENAMHI · UTP
      </footer>
    </div>
  )
}
