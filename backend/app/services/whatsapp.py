"""
Cliente HTTP del microservicio whatsapp-worker (Baileys).
Todas las llamadas incluyen la cabecera X-Internal-Key compartida.
"""
import httpx
from app.core.config import obtener_configuracion

config = obtener_configuracion()
BASE = config.url_whatsapp_worker.rstrip("/")
TIMEOUT = 20.0


def _headers() -> dict:
    return {"x-internal-key": config.clave_api_whatsapp_worker}


class WorkerNoDisponible(Exception):
    """El microservicio whatsapp-worker no responde."""


async def _get(path: str) -> dict:
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as cli:
            r = await cli.get(f"{BASE}{path}", headers=_headers())
            return {"_status": r.status_code, **(r.json() if r.content else {})}
    except httpx.HTTPError as e:
        raise WorkerNoDisponible(str(e))


async def _post(path: str, body: dict | None = None) -> dict:
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as cli:
            r = await cli.post(f"{BASE}{path}", headers=_headers(), json=body or {})
            return {"_status": r.status_code, **(r.json() if r.content else {})}
    except httpx.HTTPError as e:
        raise WorkerNoDisponible(str(e))


# ── Dispositivo / sesión emisora ─────────────────────────────────────────────
async def estado_dispositivo(session_id: str) -> dict:
    return await _get(f"/sessions/{session_id}")


async def crear_dispositivo(session_id: str, nombre: str = "Alertas CosechaIA") -> dict:
    return await _post("/sessions", {"id": session_id, "nombre": nombre, "proposito": "alertas"})


async def obtener_qr(session_id: str) -> dict:
    return await _get(f"/sessions/{session_id}/qr")


async def reconectar_dispositivo(session_id: str) -> dict:
    return await _post(f"/sessions/{session_id}/reconnect")


# ── Envío de mensajes ────────────────────────────────────────────────────────
async def enviar_mensaje(session_id: str, telefono: str, mensaje: str) -> dict:
    return await _post("/messages/send", {
        "session_id": session_id,
        "phone": telefono,
        "message": mensaje,
    })
