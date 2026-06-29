"""
Panel de configuración del número emisor (dispositivo WhatsApp que envía alertas).
Hace de proxy al whatsapp-worker, añadiendo la clave interna.
"""
from fastapi import APIRouter

from app.core.config import obtener_configuracion
from app.services import whatsapp

config = obtener_configuracion()
router = APIRouter(prefix="/api/v1/dispositivo", tags=["Dispositivo WhatsApp"])
SESSION = config.session_alertas


@router.get("")
async def estado():
    """Estado del dispositivo emisor (CONNECTED, WAITING_QR, etc.)."""
    try:
        info = await whatsapp.estado_dispositivo(SESSION)
        if info.get("_status") == 404:
            return {"estado": "NO_CREADO", "session_id": SESSION}
        return {"session_id": SESSION, **info}
    except whatsapp.WorkerNoDisponible:
        return {"estado": "WORKER_OFFLINE", "session_id": SESSION}


@router.post("/conectar")
async def conectar():
    """Crea (o reusa) el dispositivo emisor y comienza a generar el QR."""
    try:
        info = await whatsapp.estado_dispositivo(SESSION)
        if info.get("_status") == 404:
            creado = await whatsapp.crear_dispositivo(SESSION)
            return {"mensaje": "Dispositivo creado, generando QR", **creado}
        # Ya existe: forzar regeneración de QR
        recon = await whatsapp.reconectar_dispositivo(SESSION)
        return {"mensaje": "Reconectando dispositivo, generando QR", **recon}
    except whatsapp.WorkerNoDisponible as e:
        return {"estado": "WORKER_OFFLINE", "error": str(e)}


@router.get("/qr")
async def qr():
    """Devuelve el QR actual (data URL base64) para escanear con WhatsApp."""
    try:
        return await whatsapp.obtener_qr(SESSION)
    except whatsapp.WorkerNoDisponible as e:
        return {"estado": "WORKER_OFFLINE", "error": str(e)}


@router.post("/reconectar")
async def reconectar():
    """Re-emparejar: limpia credenciales y regenera QR."""
    try:
        return await whatsapp.reconectar_dispositivo(SESSION)
    except whatsapp.WorkerNoDisponible as e:
        return {"estado": "WORKER_OFFLINE", "error": str(e)}
