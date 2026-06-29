"""
Modelo SQLAlchemy: suscriptores que reciben alertas por WhatsApp.

Como la ENA es anónima (sin teléfonos), los productores reales se registran aquí
con su número y su perfil productivo, para evaluar su riesgo y notificarlos.
"""
from datetime import datetime
from sqlalchemy import Integer, Float, String, Boolean, DateTime
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Suscriptor(Base):
    __tablename__ = "suscriptores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    activo: Mapped[bool] = mapped_column(Boolean, default=True)

    # Identificación
    nombre: Mapped[str] = mapped_column(String(120))
    telefono: Mapped[str] = mapped_column(String(20))  # con código país, ej. 51987654321

    # Ubicación
    departamento_ccdd: Mapped[int] = mapped_column(Integer)
    departamento: Mapped[str] = mapped_column(String(60))
    region: Mapped[int] = mapped_column(Integer, default=2)  # 1=Costa 2=Sierra 3=Selva

    # Cultivos de interés (lista separada por comas)
    cultivos: Mapped[str] = mapped_column(String(500), default="")

    # Perfil productivo (para el modelo — se deriva automáticamente del departamento)
    superficie_ha: Mapped[float] = mapped_column(Float, default=1.0)
    num_cultivos: Mapped[int] = mapped_column(Integer, default=1)
    tiene_riego: Mapped[bool] = mapped_column(Boolean, default=False)
    recibio_asistencia_tecnica: Mapped[bool] = mapped_column(Boolean, default=False)
    usa_pesticida: Mapped[bool] = mapped_column(Boolean, default=False)
    usa_semilla_certificada: Mapped[bool] = mapped_column(Boolean, default=False)

    def a_perfil(self) -> dict:
        """Convierte el suscriptor al perfil que espera el predictor."""
        return {
            "departamento_ccdd": self.departamento_ccdd,
            "region": self.region,
            "superficie_ha": self.superficie_ha,
            "num_cultivos": self.num_cultivos,
            "tiene_riego": self.tiene_riego,
            "recibio_asistencia_tecnica": self.recibio_asistencia_tecnica,
            "usa_pesticida": self.usa_pesticida,
            "usa_semilla_certificada": self.usa_semilla_certificada,
        }
