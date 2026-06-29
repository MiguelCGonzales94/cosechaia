"""
Ingeniería de características para el modelo predictivo de riesgo de pérdida.
"""
import pandas as pd
from ml.config import DPTOS_ALTO_RIESGO, VARIABLE_OBJETIVO

# Columnas de entrada para el modelo (deben existir en el dataset maestro)
FEATURES_MODELO = [
    "CCDD", "REGION", "DOMINIO",
    "P104_SUP_ha",
    "P229A_1", "P229A_2", "P229A_3",
    "P229B", "P229F",
    "P242_1", "P242_2", "P242_3", "P242_4",
    "P410A",
    "num_cultivos", "sup_cosechada_ha", "prod_kg_sum", "uso_semilla_cert",
    "costo_total_soles", "jornales_total",
    "zona_alto_riesgo",
]


def agregar_feature_zona_riesgo(df: pd.DataFrame) -> pd.DataFrame:
    """Agrega 'zona_alto_riesgo' = 1 para departamentos de alta vulnerabilidad."""
    df = df.copy()
    df["zona_alto_riesgo"] = df["CCDD"].isin(DPTOS_ALTO_RIESGO).astype(int)
    return df


def preparar_features(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """
    Selecciona features disponibles, convierte a numérico, imputa con mediana.
    Devuelve (X, y) listos para sklearn.
    """
    cols_disp = [c for c in FEATURES_MODELO if c in df.columns]
    X = df[cols_disp].copy()

    for col in X.columns:
        X[col] = pd.to_numeric(X[col], errors="coerce")
        X[col] = X[col].fillna(X[col].median())

    y = df[VARIABLE_OBJETIVO].fillna(0).astype(int)
    return X, y


def resumen_features(X: pd.DataFrame, y: pd.Series) -> pd.DataFrame:
    """Correlación de cada feature con la variable objetivo (valor absoluto desc.)."""
    return (
        X.corrwith(y)
        .rename("correlacion")
        .sort_values(key=abs, ascending=False)
        .to_frame()
    )
