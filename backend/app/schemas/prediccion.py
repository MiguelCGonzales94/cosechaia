"""
Esquemas Pydantic para los endpoints de predicción y estadísticas.
"""
from typing import Optional
from pydantic import BaseModel, Field


# ── Request: perfil del productor para el simulador ──────────────────────────
class PerfilProductor(BaseModel):
    """
    Perfil de una unidad agropecuaria para estimar su riesgo de pérdida.
    Todos los campos son opcionales; los ausentes se imputan con la mediana
    del dataset de entrenamiento (ENA 2022).
    """
    departamento_ccdd: Optional[int] = Field(
        None, ge=1, le=25, description="Código de departamento (1-25)")
    region: Optional[int] = Field(
        None, ge=1, le=3, description="1=Costa, 2=Sierra, 3=Selva")
    dominio: Optional[int] = Field(None, ge=1, le=8)
    superficie_ha: Optional[float] = Field(
        None, ge=0, description="Superficie total de la UA (hectáreas)")

    usa_abono_organico: Optional[bool] = None
    usa_fertilizante_quimico: Optional[bool] = None
    usa_pesticida: Optional[bool] = None
    recibio_asistencia_tecnica: Optional[bool] = None
    recibio_capacitacion: Optional[bool] = None
    tiene_riego: Optional[bool] = None
    tiene_credito: Optional[bool] = None
    usa_semilla_certificada: Optional[bool] = None

    num_cultivos: Optional[int] = Field(None, ge=0)
    superficie_cosechada_ha: Optional[float] = Field(None, ge=0)
    produccion_kg: Optional[float] = Field(None, ge=0)
    costo_total_soles: Optional[float] = Field(None, ge=0)
    jornales_total: Optional[float] = Field(None, ge=0)

    model_config = {
        "json_schema_extra": {
            "example": {
                "departamento_ccdd": 21,
                "region": 2,
                "superficie_ha": 1.5,
                "usa_pesticida": False,
                "recibio_asistencia_tecnica": False,
                "tiene_riego": False,
                "num_cultivos": 3,
            }
        }
    }


# ── Responses ────────────────────────────────────────────────────────────────
class RespuestaPrediccion(BaseModel):
    probabilidad_perdida: float
    nivel_riesgo: str
    interpretacion: str


class DistribucionRiesgo(BaseModel):
    Alto: int
    Medio: int
    Bajo: int


class RespuestaResumen(BaseModel):
    anio: int
    total_unidades: int
    unidades_con_perdida_real: int
    tasa_perdida_real: float
    auc_roc_modelo: float
    distribucion_riesgo: DistribucionRiesgo
    total_departamentos: int


class RiesgoDepartamento(BaseModel):
    ccdd: int
    departamento: str
    total_unidades: int
    prob_media: float
    tasa_perdida_real: float
    unidades_riesgo_alto: int
    pct_riesgo_alto: float


class ImportanciaFeature(BaseModel):
    variable: str
    nombre_amigable: str
    importancia: float
