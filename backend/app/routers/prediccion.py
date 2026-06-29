"""
Endpoint del simulador: estima el riesgo de pérdida para un perfil de productor.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.predictor import obtener_predictor
from app.schemas.prediccion import PerfilProductor, RespuestaPrediccion
from app.core.database import obtener_sesion_base_datos
from app.core.logging_config import obtener_logger
from app.models.prediccion import Prediccion

logger = obtener_logger(__name__)
router = APIRouter(prefix="/api/v1", tags=["Predicción"])


@router.post("/predecir", response_model=RespuestaPrediccion)
async def predecir_riesgo(
    perfil: PerfilProductor,
    db: AsyncSession = Depends(obtener_sesion_base_datos),
):
    """
    Predice la probabilidad y nivel de riesgo de pérdida de cosecha.
    Persiste la consulta en MySQL (best-effort; no falla si la BD no está activa).
    """
    datos = perfil.model_dump(exclude_none=True)
    resultado = obtener_predictor().predecir(datos)

    try:
        registro = Prediccion(
            perfil=datos,
            probabilidad_perdida=resultado["probabilidad_perdida"],
            nivel_riesgo=resultado["nivel_riesgo"],
        )
        db.add(registro)
        await db.commit()
    except Exception as e:  # BD no disponible u otro error de persistencia
        await db.rollback()
        logger.warning(f"No se pudo persistir la predicción: {e}")

    return resultado
