"""
Evaluación y envío de alertas tempranas + historial.
"""
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import obtener_sesion_base_datos
from app.models.alerta import Alerta
from app.models.suscriptor import Suscriptor
from app.schemas.suscriptor import AlertaRespuesta, ResultadoEvaluacion
from app.services.alertas import evaluar_y_enviar, evaluar_uno

router = APIRouter(prefix="/api/v1/alertas", tags=["Alertas"])


@router.post("/evaluar", response_model=ResultadoEvaluacion)
async def evaluar(
    solo_simular: bool = Query(False),
    db: AsyncSession = Depends(obtener_sesion_base_datos),
):
    """Evalúa a todos los suscriptores y envía alertas."""
    return await evaluar_y_enviar(db, solo_simular=solo_simular)


@router.post("/evaluar/{suscriptor_id}", response_model=ResultadoEvaluacion)
async def evaluar_suscriptor(
    suscriptor_id: int,
    solo_simular: bool = Query(False),
    db: AsyncSession = Depends(obtener_sesion_base_datos),
):
    """Evalúa y envía alerta a un suscriptor específico."""
    s = await db.get(Suscriptor, suscriptor_id)
    if not s:
        raise HTTPException(404, "Suscriptor no encontrado")
    return await evaluar_uno(db, s, solo_simular=solo_simular)


@router.get("", response_model=list[AlertaRespuesta])
async def historial(
    limite: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(obtener_sesion_base_datos),
):
    res = await db.execute(select(Alerta).order_by(Alerta.creado_en.desc()).limit(limite))
    return res.scalars().all()
