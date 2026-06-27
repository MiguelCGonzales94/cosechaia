"""Tests para endpoints básicos de la aplicación."""

import pytest
from httpx import AsyncClient
from app.main import aplicacion


@pytest.mark.integration
async def test_endpoint_raiz():
    """Verifica que el endpoint raíz retorna información correcta."""
    async with AsyncClient(app=aplicacion, base_url="http://test") as cliente:
        respuesta = await cliente.get("/")

        assert respuesta.status_code == 200
        datos = respuesta.json()
        assert datos["nombre"] == "COSECHAIA"
        assert "version" in datos
        assert datos["estado"] == "en ejecución"


@pytest.mark.integration
async def test_endpoint_health():
    """Verifica que el endpoint health retorna estado correcto."""
    async with AsyncClient(app=aplicacion, base_url="http://test") as cliente:
        respuesta = await cliente.get("/health")

        assert respuesta.status_code == 200
        datos = respuesta.json()
        assert datos["estado"] == "saludable"
        assert datos["aplicacion"] == "COSECHAIA"
        assert "version" in datos


@pytest.mark.integration
async def test_endpoint_inexistente():
    """Verifica que endpoints inexistentes retornan 404."""
    async with AsyncClient(app=aplicacion, base_url="http://test") as cliente:
        respuesta = await cliente.get("/ruta-inexistente-123")

        assert respuesta.status_code == 404
