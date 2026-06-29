"""
Panel de suscriptores: registro de productores con su número y perfil productivo.
"""
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import obtener_sesion_base_datos
from app.models.suscriptor import Suscriptor
from app.schemas.suscriptor import SuscriptorCrear, SuscriptorRespuesta

router = APIRouter(prefix="/api/v1/suscriptores", tags=["Suscriptores"])


def _perfil_tipico(ccdd: int) -> dict:
    """Lee perfil típico del departamento para auto-derivar región y prácticas."""
    import pandas as pd
    ruta = Path(__file__).resolve().parents[3] / "data" / "entrada" / "perfil_tipico_dpto.csv"
    if not ruta.exists():
        return {}
    df = pd.read_csv(ruta)
    fila = df[df["CCDD"] == ccdd]
    if fila.empty:
        return {}
    r = fila.iloc[0]
    return {
        "region": int(r["region_tipica"]),
        "dominio": int(r["dominio_tipico"]),
        "superficie_ha": float(r["sup_ha_mediana"]) if str(r["sup_ha_mediana"]) != "nan" else 1.5,
        "num_cultivos": int(r["num_cultivos"]) if str(r["num_cultivos"]) != "nan" else 2,
        "tiene_riego": float(r["pct_riego"]) >= 0.5 if str(r["pct_riego"]) != "nan" else False,
        "recibio_asistencia_tecnica": float(r["pct_asistencia"]) >= 0.5 if str(r["pct_asistencia"]) != "nan" else False,
        "usa_pesticida": float(r["pct_pesticida"]) >= 0.5 if str(r["pct_pesticida"]) != "nan" else False,
        "usa_semilla_certificada": False,
    }


@router.get("", response_model=list[SuscriptorRespuesta])
async def listar(db: AsyncSession = Depends(obtener_sesion_base_datos)):
    res = await db.execute(select(Suscriptor).order_by(Suscriptor.creado_en.desc()))
    return res.scalars().all()


@router.post("", response_model=SuscriptorRespuesta, status_code=201)
async def crear(datos: SuscriptorCrear, db: AsyncSession = Depends(obtener_sesion_base_datos)):
    datos_dict = datos.model_dump()

    # Convertir lista de cultivos a string
    cultivos_lista = datos_dict.pop("cultivos", [])
    datos_dict["cultivos"] = ",".join(cultivos_lista)

    # Auto-derivar perfil del departamento
    perfil = _perfil_tipico(datos.departamento_ccdd)
    for campo in ["region", "superficie_ha", "num_cultivos",
                  "tiene_riego", "recibio_asistencia_tecnica",
                  "usa_pesticida", "usa_semilla_certificada"]:
        if campo in perfil:
            datos_dict[campo] = perfil[campo]

    suscriptor = Suscriptor(**datos_dict)
    db.add(suscriptor)
    await db.commit()
    await db.refresh(suscriptor)
    return suscriptor


@router.put("/{suscriptor_id}", response_model=SuscriptorRespuesta)
async def actualizar(suscriptor_id: int, datos: SuscriptorCrear, db: AsyncSession = Depends(obtener_sesion_base_datos)):
    s = await db.get(Suscriptor, suscriptor_id)
    if not s:
        raise HTTPException(404, "Suscriptor no encontrado")

    cultivos_lista = datos.model_dump().get("cultivos", [])
    s.nombre            = datos.nombre
    s.telefono          = datos.telefono
    s.departamento_ccdd = datos.departamento_ccdd
    s.departamento      = datos.departamento
    s.cultivos          = ",".join(cultivos_lista)

    perfil = _perfil_tipico(datos.departamento_ccdd)
    for campo in ["region", "superficie_ha", "num_cultivos",
                  "tiene_riego", "recibio_asistencia_tecnica",
                  "usa_pesticida", "usa_semilla_certificada"]:
        if campo in perfil:
            setattr(s, campo, perfil[campo])

    await db.commit()
    await db.refresh(s)
    return s


@router.delete("/{suscriptor_id}", status_code=204)
async def eliminar(suscriptor_id: int, db: AsyncSession = Depends(obtener_sesion_base_datos)):
    suscriptor = await db.get(Suscriptor, suscriptor_id)
    if not suscriptor:
        raise HTTPException(404, "Suscriptor no encontrado")
    await db.delete(suscriptor)
    await db.commit()
