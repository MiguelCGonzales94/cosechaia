"""
Modelo SQLAlchemy: historial de alertas enviadas por WhatsApp.
"""
from datetime import datetime
from sqlalchemy import Integer, Float, String, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Alerta(Base):
    __tablename__ = "alertas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    suscriptor_id: Mapped[int] = mapped_column(ForeignKey("suscriptores.id"))
    suscriptor_nombre: Mapped[str] = mapped_column(String(120))
    telefono: Mapped[str] = mapped_column(String(20))

    nivel_riesgo: Mapped[str] = mapped_column(String(10))
    probabilidad: Mapped[float] = mapped_column(Float)
    eventos_clima: Mapped[str] = mapped_column(String(120), default="")  # "helada,sequia"
    mensaje: Mapped[str] = mapped_column(Text)

    enviado: Mapped[bool] = mapped_column(Boolean, default=False)
    error: Mapped[str] = mapped_column(String(255), default="")
