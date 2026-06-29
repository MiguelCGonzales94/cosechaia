"""Tests del módulo de entrenamiento de modelos."""
import pytest
import numpy as np
import pandas as pd
from ml.features.ingenieria import agregar_feature_zona_riesgo, preparar_features
from ml.models.entrenamiento import dividir_datos, entrenar
from ml.config import SEMILLA, TEST_SIZE


def _get_X_y(df_maestro_sintetico):
    df = agregar_feature_zona_riesgo(df_maestro_sintetico)
    return preparar_features(df)


def test_dividir_datos_proporciones(df_maestro_sintetico):
    X, y = _get_X_y(df_maestro_sintetico)
    X_train, X_test, y_train, y_test = dividir_datos(X, y)
    total = len(X_train) + len(X_test)
    assert total == len(X)
    assert abs(len(X_test) / total - TEST_SIZE) < 0.05


def test_dividir_datos_reproducible(df_maestro_sintetico):
    X, y = _get_X_y(df_maestro_sintetico)
    split1 = dividir_datos(X, y)
    split2 = dividir_datos(X, y)
    pd.testing.assert_frame_equal(split1[0], split2[0])


def test_entrenar_nombre_invalido(df_maestro_sintetico):
    X, y = _get_X_y(df_maestro_sintetico)
    X_train, X_test, y_train, _ = dividir_datos(X, y)
    with pytest.raises(ValueError, match="no reconocido"):
        entrenar(X_train, y_train, "Modelo Inventado")


@pytest.mark.parametrize("nombre", ["Regresion Logistica", "Random Forest", "XGBoost"])
def test_entrenar_predice(nombre, df_maestro_sintetico):
    X, y = _get_X_y(df_maestro_sintetico)
    X_train, X_test, y_train, _ = dividir_datos(X, y)
    modelo = entrenar(X_train, y_train, nombre)
    preds = modelo.predict(X_test)
    assert len(preds) == len(X_test)
    assert set(preds).issubset({0, 1})


@pytest.mark.parametrize("nombre", ["Regresion Logistica", "Random Forest", "XGBoost"])
def test_entrenar_tiene_predict_proba(nombre, df_maestro_sintetico):
    X, y = _get_X_y(df_maestro_sintetico)
    X_train, X_test, y_train, _ = dividir_datos(X, y)
    modelo = entrenar(X_train, y_train, nombre)
    proba = modelo.predict_proba(X_test)
    assert proba.shape == (len(X_test), 2)
    assert np.allclose(proba.sum(axis=1), 1.0)
