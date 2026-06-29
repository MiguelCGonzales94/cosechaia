"""
Fixtures compartidos para los tests de CosechaIA.
Usa datos sintéticos — no depende de los CSVs reales.
"""
import numpy as np
import pandas as pd
import pytest

from ml.config import COLS_JOIN


@pytest.fixture
def df_perdida_sintetico():
    """DataFrame mínimo que simula el módulo de pérdida de la ENA."""
    rng = np.random.default_rng(42)
    n = 50
    return pd.DataFrame({
        "CONGLOMERADO": rng.integers(1, 10, n),
        "NSELUA":       rng.integers(1,  5, n),
        "UA":           rng.integers(1, 20, n),
        "P224A_N":      rng.integers(0,  3, n),
        "P224D_SUP_1":  rng.uniform(0, 5, n),
        "P224E_1": rng.integers(0, 2, n),
        "P224E_2": rng.integers(0, 2, n),
        "P224E_3": rng.integers(0, 2, n),
        "P224E_4": rng.integers(0, 2, n),
        "P224E_5": rng.integers(0, 2, n),
        "P224E_6": rng.integers(0, 2, n),
        "P224E_7": rng.integers(0, 2, n),
    })


@pytest.fixture
def df_maestro_sintetico():
    """Dataset maestro sintético para tests de features y modelos."""
    rng = np.random.default_rng(42)
    n = 200
    df = pd.DataFrame({
        "CONGLOMERADO": rng.integers(1, 30, n),
        "NSELUA":       rng.integers(1,  5, n),
        "UA":           rng.integers(1, 20, n),
        "CCDD":         rng.integers(1, 25, n),
        "REGION":       rng.integers(1,  3, n),
        "DOMINIO":      rng.integers(1,  7, n),
        "P104_SUP_ha":  rng.uniform(0.1, 20, n),
        "P229A_1": rng.integers(0, 2, n),
        "P229A_2": rng.integers(0, 2, n),
        "P229A_3": rng.integers(0, 2, n),
        "P229B":        rng.integers(1, 3, n),
        "P229F":        rng.integers(1, 3, n),
        "P242_1": rng.integers(0, 2, n),
        "P242_2": rng.integers(0, 2, n),
        "P242_3": rng.integers(0, 2, n),
        "P242_4": rng.integers(0, 2, n),
        "P410A":        rng.integers(1, 3, n),
        "num_cultivos":     rng.integers(1, 5, n),
        "sup_cosechada_ha": rng.uniform(0.1, 10, n),
        "prod_kg_sum":      rng.uniform(100, 5000, n),
        "uso_semilla_cert": rng.integers(0, 2, n),
        "costo_total_soles":rng.uniform(200, 8000, n),
        "jornales_total":   rng.integers(5, 100, n),
        "tuvo_perdida":     rng.integers(0, 2, n),
    })
    return df
