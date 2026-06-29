"""Esquemas Pydantic para suscriptores y alertas."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class SuscriptorCrear(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=120)
    telefono: str = Field(..., description="Con código de país, ej. 51987654321")
    departamento_ccdd: int = Field(..., ge=1, le=25)
    departamento: str
    cultivos: list[str] = Field(default_factory=list, description="Cultivos de interés")
    # Campos opcionales — se auto-derivan del departamento si no se envían
    region: int = Field(2, ge=1, le=3)
    superficie_ha: float = Field(1.0, ge=0)
    num_cultivos: int = Field(1, ge=0)
    tiene_riego: bool = False
    recibio_asistencia_tecnica: bool = False
    usa_pesticida: bool = False
    usa_semilla_certificada: bool = False

    @field_validator("telefono")
    @classmethod
    def validar_telefono(cls, v: str) -> str:
        limpio = "".join(c for c in v if c.isdigit())
        if not (7 <= len(limpio) <= 15):
            raise ValueError("Teléfono inválido (7-15 dígitos, con código de país)")
        return limpio


class SuscriptorRespuesta(BaseModel):
    id: int
    nombre: str
    telefono: str
    departamento: str
    departamento_ccdd: int
    region: int
    cultivos: str
    superficie_ha: float
    num_cultivos: int
    tiene_riego: bool
    recibio_asistencia_tecnica: bool
    usa_pesticida: bool
    usa_semilla_certificada: bool
    activo: bool
    creado_en: datetime

    model_config = {"from_attributes": True}


class AlertaRespuesta(BaseModel):
    id: int
    suscriptor_nombre: str
    telefono: str
    nivel_riesgo: str
    probabilidad: float
    eventos_clima: str
    enviado: bool
    error: str
    creado_en: datetime

    model_config = {"from_attributes": True}


class ResultadoEvaluacion(BaseModel):
    total_suscriptores: int
    alertas_generadas: int
    enviadas: int
    fallidas: int
    detalle: list[dict]
