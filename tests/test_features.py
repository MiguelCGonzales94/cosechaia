"""Tests del módulo de ingeniería de características."""
import pandas as pd
import numpy as np
import pytest
from ml.features.ingenieria import (
    agregar_feature_zona_riesgo,
    preparar_features,
    resumen_features,
)
from ml.config import DPTOS_ALTO_RIESGO


def test_zona_alto_riesgo_cajamarca(df_maestro_sintetico):
    df = df_maestro_sintetico.copy()
    df["CCDD"] = 6  # Cajamarca
    resultado = agregar_feature_zona_riesgo(df)
    assert (resultado["zona_alto_riesgo"] == 1).all()


def test_zona_alto_riesgo_lima(df_maestro_sintetico):
    df = df_maestro_sintetico.copy()
    df["CCDD"] = 15  # Lima
    resultado = agregar_feature_zona_riesgo(df)
    assert (resultado["zona_alto_riesgo"] == 0).all()


def test_preparar_features_sin_nulos(df_maestro_sintetico):
    df = agregar_feature_zona_riesgo(df_maestro_sintetico)
    X, y = preparar_features(df)
    assert X.isnull().sum().sum() == 0, "X contiene nulos tras imputación"


def test_preparar_features_y_binario(df_maestro_sintetico):
    df = agregar_feature_zona_riesgo(df_maestro_sintetico)
    _, y = preparar_features(df)
    assert y.isin([0, 1]).all()


def test_preparar_features_no_modifica_original(df_maestro_sintetico):
    df_original = df_maestro_sintetico.copy()
    df = agregar_feature_zona_riesgo(df_maestro_sintetico)
    preparar_features(df)
    # El DataFrame original no debe cambiar
    pd.testing.assert_frame_equal(df_maestro_sintetico, df_original)


def test_resumen_features_ordenado(df_maestro_sintetico):
    df = agregar_feature_zona_riesgo(df_maestro_sintetico)
    X, y = preparar_features(df)
    resumen = resumen_features(X, y)
    correlaciones = resumen["correlacion"].abs().values
    assert list(correlaciones) == sorted(correlaciones, reverse=True)


def test_preparar_features_con_nulos_en_entrada(df_maestro_sintetico):
    df = df_maestro_sintetico.copy()
    df = agregar_feature_zona_riesgo(df)
    df.loc[df.index[:10], "P104_SUP_ha"] = np.nan
    X, _ = preparar_features(df)
    assert X["P104_SUP_ha"].isnull().sum() == 0
