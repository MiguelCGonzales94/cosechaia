import { useEffect, useState, useRef } from 'react'
import { api } from '../api/client.js'

const ESTADOS = {
  CONNECTED:     { txt: 'Conectado', color: 'bg-green-100 text-green-800', icon: '✅' },
  WAITING_QR:    { txt: 'Esperando escaneo de QR', color: 'bg-amber-100 text-amber-800', icon: '📲' },
  CONNECTING:    { txt: 'Conectando…', color: 'bg-blue-100 text-blue-800', icon: '🔄' },
  STARTING:      { txt: 'Iniciando…', color: 'bg-gray-100 text-gray-700', icon: '⏳' },
  DISCONNECTED:  { txt: 'Desconectado', color: 'bg-red-100 text-red-800', icon: '⚠️' },
  LOGGED_OUT:    { txt: 'Sesión cerrada', color: 'bg-red-100 text-red-800', icon: '🚪' },
  NO_CREADO:     { txt: 'No configurado', color: 'bg-gray-100 text-gray-700', icon: '➕' },
  WORKER_OFFLINE:{ txt: 'Servicio WhatsApp apagado', color: 'bg-red-100 text-red-800', icon: '🔌' },
}

export default function Configuracion() {
  const [estado, setEstado] = useState(null)
  const [qr, setQr] = useState(null)
  const [numero, setNumero] = useState(null)
  const [cargando, setCargando] = useState(false)
  const timer = useRef(null)

  const refrescar = async () => {
    try {
      const info = await api.dispositivoEstado()
      setEstado(info.estado)
      setNumero(info.numero || null)
      if (info.estado === 'WAITING_QR') {
        try { const q = await api.dispositivoQR(); setQr(q.qr || null) } catch { setQr(null) }
      } else {
        setQr(null)
      }
    } catch (e) {
      setEstado('WORKER_OFFLINE')
    }
  }

  useEffect(() => {
    refrescar()
    timer.current = setInterval(refrescar, 3000) // polling
    return () => clearInterval(timer.current)
  }, [])

  const conectar = async () => {
    setCargando(true)
    try { await api.dispositivoConectar(); await refrescar() } finally { setCargando(false) }
  }
  const reconectar = async () => {
    setCargando(true)
    try { await api.dispositivoReconectar(); setQr(null); await refrescar() } finally { setCargando(false) }
  }

  const info = ESTADOS[estado] || ESTADOS.STARTING

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-extrabold text-gray-800">Configuración del número emisor</h1>
        <p className="text-gray-500">
          Vincula el número de WhatsApp que enviará las alertas a los suscriptores.
        </p>
      </header>

      <div className="card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="seccion-titulo">Estado del dispositivo</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${info.color}`}>
                {info.icon} {info.txt}
              </span>
            </div>
            {numero && <p className="text-sm text-gray-600 mt-2">Número conectado: <b>+{numero}</b></p>}
          </div>
          <div className="flex gap-2">
            {(estado === 'NO_CREADO' || estado === 'WORKER_OFFLINE') && (
              <button onClick={conectar} disabled={cargando}
                className="bg-cosecha-600 hover:bg-cosecha-700 text-white font-semibold px-4 py-2 rounded-xl transition disabled:opacity-60">
                {cargando ? 'Conectando…' : 'Conectar dispositivo'}
              </button>
            )}
            {['CONNECTED','WAITING_QR','DISCONNECTED','LOGGED_OUT','CONNECTING','STARTING'].includes(estado) && (
              <button onClick={reconectar} disabled={cargando}
                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2 rounded-xl transition disabled:opacity-60">
                {cargando ? '…' : 'Regenerar QR'}
              </button>
            )}
          </div>
        </div>

        {/* QR */}
        {estado === 'WAITING_QR' && (
          <div className="border-t border-gray-100 pt-5 text-center">
            <p className="text-sm text-gray-600 mb-3">
              Abre <b>WhatsApp → Dispositivos vinculados → Vincular dispositivo</b> y escanea:
            </p>
            {qr ? (
              <img src={qr} alt="Código QR de WhatsApp" className="w-60 h-60 mx-auto rounded-xl border border-gray-200" />
            ) : (
              <div className="w-60 h-60 mx-auto grid place-items-center text-gray-400 animate-pulse">Generando QR…</div>
            )}
          </div>
        )}

        {estado === 'CONNECTED' && (
          <div className="border-t border-gray-100 pt-5 text-green-700 text-sm">
            ✅ El dispositivo está listo para enviar alertas. Ve a <b>Suscriptores</b> para gestionar destinatarios.
          </div>
        )}

        {estado === 'WORKER_OFFLINE' && (
          <div className="border-t border-gray-100 pt-5 text-red-700 text-sm">
            🔌 El microservicio <code>whatsapp-worker</code> no responde. Inícialo con:
            <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 mt-2 text-xs overflow-x-auto">cd whatsapp-worker
npm install
npm run dev</pre>
          </div>
        )}
      </div>
    </div>
  )
}
