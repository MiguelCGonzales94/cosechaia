import pytest
import asyncio
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

from app.main import aplicacion
from app.core.database import Base, obtener_sesion_base_datos
from app.core.config import Configuracion


# Configuración para tests
class ConfiguracionTests(Configuracion):
    """Configuración específica para tests."""
    url_base_datos: str = "sqlite+aiosqlite:///:memory:"
    ambiente: str = "test"
    debug: bool = False


@pytest.fixture(scope="session")
def evento_bucle():
    """Crea un event loop para tests async."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
async def sesion_test():
    """Crea una sesión de prueba con base de datos en memoria."""
    # Crear engine de prueba
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=None,
    )

    # Crear tablas
    async with engine.begin() as conexion:
        await conexion.run_sync(Base.metadata.create_all)

    # Crear session factory
    SesionLocal = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with SesionLocal() as sesion:
        yield sesion

    # Cleanup
    async with engine.begin() as conexion:
        await conexion.run_sync(Base.metadata.drop_all)


@pytest.fixture
async def cliente_prueba(sesion_test):
    """Crea un cliente HTTP para tests."""

    async def obtener_sesion_override():
        yield sesion_test

    aplicacion.dependency_overrides[obtener_sesion_base_datos] = obtener_sesion_override

    async with AsyncClient(app=aplicacion, base_url="http://test") as cliente:
        yield cliente

    aplicacion.dependency_overrides.clear()
