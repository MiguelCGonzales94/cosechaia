"""
Carga de datasets ENA 2019 y ENA 2022 desde Data_limpia.
"""
import pandas as pd
from ml.config import RUTAS_CSV, COLS_JOIN, CAUSAS_PERDIDA


def cargar(nombre: str, **kwargs) -> pd.DataFrame:
    """Carga un dataset por nombre clave definido en config.RUTAS_CSV."""
    if nombre not in RUTAS_CSV:
        raise ValueError(
            f"Dataset '{nombre}' no reconocido. "
            f"Disponibles: {sorted(RUTAS_CSV)}"
        )
    ruta = RUTAS_CSV[nombre]
    if not ruta.exists():
        raise FileNotFoundError(f"Archivo no encontrado: {ruta}")
    return pd.read_csv(ruta, encoding="latin1", low_memory=False, **kwargs)


def cargar_perdida(anio: int = 2022) -> pd.DataFrame:
    """
    Carga el módulo de pérdida y agrega:
      - tuvo_perdida: 1 si P224A_N > 0
      - columnas renombradas por causa de pérdida
    """
    df = cargar(f"perdida_{anio}")
    df["tuvo_perdida"] = (df["P224A_N"].fillna(0) > 0).astype(int)
    return df.rename(columns=CAUSAS_PERDIDA)
