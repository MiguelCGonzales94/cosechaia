"""
Modelo SQLAlchemy: historial de predicciones del simulador.
Cada llamada a /predecir se persiste (best-effort) en MySQL.
"""
from datetime import datetime
from sqlalchemy import Integer, Float, String, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Prediccion(Base):
    __tablename__ = "predicciones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Entrada (perfil enviado) y salida del modelo
    perfil: Mapped[dict] = mapped_column(JSON)
    probabilidad_perdida: Mapped[float] = mapped_column(Float)
    nivel_riesgo: Mapped[str] = mapped_column(String(10))
