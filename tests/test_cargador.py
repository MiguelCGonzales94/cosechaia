"""Tests del módulo de carga de datos."""
import pytest
from ml.data.cargador import cargar, cargar_perdida


def test_cargar_nombre_invalido():
    with pytest.raises(ValueError, match="no reconocido"):
        cargar("modulo_inexistente")


def test_cargar_perdida_2022_columnas():
    df = cargar_perdida(2022)
    assert "tuvo_perdida" in df.columns
    # Causas renombradas deben existir
    assert "perdida_sequia" in df.columns
    assert "perdida_helada" in df.columns


def test_cargar_perdida_2022_valores_binarios():
    df = cargar_perdida(2022)
    assert df["tuvo_perdida"].isin([0, 1]).all()


def test_cargar_perdida_sin_negativos():
    df = cargar_perdida(2022)
    assert (df["tuvo_perdida"] >= 0).all()


def test_cargar_caracteristicas_2022_tiene_clave_join():
    df = cargar("caracteristicas_2022")
    for col in ["CONGLOMERADO", "NSELUA", "UA"]:
        assert col in df.columns, f"Falta columna de join: {col}"


def test_cargar_cosechada_2022_no_vacio():
    df = cargar("cosechada_2022")
    assert len(df) > 0
