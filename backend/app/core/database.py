from sqlalchemy.ext.asyncio import (
    create_async_engine,
    AsyncSession,
    async_sessionmaker,
)
from sqlalchemy.orm import declarative_base
from sqlalchemy.pool import NullPool
from app.core.config import obtener_configuracion

# Configuración
config = obtener_configuracion()

# Base para todos los modelos
Base = declarative_base()

# Engine asincrónico
engine = create_async_engine(
    config.url_base_datos,
    echo=config.echo_sql,
    future=True,
    poolclass=NullPool if config.ambiente == "test" else None,
)

# Session factory asincrónica
SesionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def obtener_sesion_base_datos() -> AsyncSession:
    """
    Dependencia para inyectar sesión de base de datos en endpoints.
    """
    async with SesionLocal() as sesion:
        yield sesion


async def inicializar_base_datos():
    """
    Crea todas las tablas definidas en los modelos.
    Debe llamarse una sola vez al inicio de la aplicación.
    """
    async with engine.begin() as conexion:
        await conexion.run_sync(Base.metadata.create_all)


async def eliminar_base_datos():
    """
    Elimina todas las tablas. Solo para testing o reset.
    """
    async with engine.begin() as conexion:
        await conexion.run_sync(Base.metadata.drop_all)


async def cerrar_conexion_base_datos():
    """
    Cierra la conexión con la base de datos.
    """
    await engine.dispose()
