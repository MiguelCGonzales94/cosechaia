"""Tests para la configuración de la aplicación."""

import pytest
from app.core.config import Configuracion, obtener_configuracion


def test_configuracion_por_defecto():
    """Verifica que la configuración se inicializa correctamente."""
    config = Configuracion()

    assert config.nombre_app == "COSECHAIA"
    assert config.version_app == "1.0.0"
    assert config.algoritmo_jwt == "HS256"


def test_obtener_configuracion_singleton():
    """Verifica que obtener_configuracion retorna instancia única."""
    config1 = obtener_configuracion()
    config2 = obtener_configuracion()

    assert config1 is config2


def test_configuracion_umbrales():
    """Verifica que los umbrales de alertas están configurados."""
    config = obtener_configuracion()

    assert config.umbral_temp_min_helada == 2.0
    assert config.umbral_temp_urgente_helada == 0.0
    assert config.umbral_precipitacion_intensa_mm == 25.0
    assert config.dias_minimos_sequia == 10
    assert config.umbral_temp_max_estres_termico == 35.0
