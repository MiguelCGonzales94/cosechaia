"""
Integración de los módulos ENA en el dataset maestro para ML.

Lógica:
  - Base: características del productor (Cap100_1) → 1 fila por UA
  - LEFT JOIN con pérdida agregada por UA → tuvo_perdida=0 para UAs sin match
  - LEFT JOIN con cosechada agregada por UA
  - LEFT JOIN con costos agregados por UA
"""
from pathlib import Path
import pandas as pd

from ml.config import (
    COLS_JOIN, COLS_GEO, CAUSAS_PERDIDA,
    FEATURES_CARACT_2022, DATA_PROCESADO, RUTAS_CSV,
)
from ml.data.cargador import cargar, cargar_perdida


def _columnas_disponibles(nombre: str, deseadas: list[str]) -> list[str]:
    """Filtra 'deseadas' a las que realmente existen en el CSV."""
    cabecera = pd.read_csv(RUTAS_CSV[nombre], nrows=0, encoding="latin1").columns.tolist()
    return [c for c in deseadas if c in cabecera]


def _agregar_cosechada(anio: int) -> pd.DataFrame:
    df = cargar(f"cosechada_{anio}")
    agg_dict = {
        "num_cultivos":     ("P204_COD",    "count"),
        "sup_cosechada_ha": ("P217_SUP_ha", "sum"),
        "prod_kg_sum":      ("P212",        "sum"),
    }
    # P223A (semilla certificada) no existe en ENA 2019
    if "P223A" in df.columns:
        agg_dict["uso_semilla_cert"] = ("P223A", "max")
    resultado = df.groupby(COLS_JOIN).agg(**agg_dict).reset_index()
    if "uso_semilla_cert" not in resultado.columns:
        resultado["uso_semilla_cert"] = 0
    return resultado


def _agregar_costos(anio: int) -> pd.DataFrame:
    df = cargar(f"costos_{anio}")
    return (
        df.groupby(COLS_JOIN)
        .agg(
            costo_total_soles=("P236", "sum"),
            jornales_total   =("P238", "sum"),
        )
        .reset_index()
    )


def construir_dataset_maestro(anio: int = 2022) -> pd.DataFrame:
    """
    Construye el dataset maestro para ML con una fila por UA.

    Variable objetivo: tuvo_perdida (1 = reportó pérdida total en al menos un cultivo).
    Tasa positivos ENA 2022: ~5.3% (1,603 de 30,293 UAs).
    """
    # 1. Base: todas las UAs encuestadas (1 fila por UA)
    cols_deseadas = COLS_JOIN + COLS_GEO + ["ANIO"] + FEATURES_CARACT_2022
    cols_ok = _columnas_disponibles(f"caracteristicas_{anio}", cols_deseadas)
    base = cargar(f"caracteristicas_{anio}")[cols_ok].copy()

    # 2. Pérdida: agregar por UA (puede haber múltiples cultivos perdidos por UA)
    causas = list(CAUSAS_PERDIDA.values())
    perdida = (
        cargar_perdida(anio)
        .groupby(COLS_JOIN)
        .agg(
            tuvo_perdida     =("tuvo_perdida", "max"),
            cultivos_perdidos=("P224A_N",      "sum"),
            sup_perdida_ha   =("P224D_SUP_1",  "sum"),
            **{c: (c, "max") for c in causas},
        )
        .reset_index()
    )

    maestro = base.merge(perdida, on=COLS_JOIN, how="left")

    # Rellenar nulos: UAs sin pérdida reportada → 0
    for col in ["tuvo_perdida", "cultivos_perdidos"] + causas:
        maestro[col] = maestro[col].fillna(0).astype(int)
    maestro["sup_perdida_ha"] = maestro["sup_perdida_ha"].fillna(0.0)

    # 3. Cosechada y costos agregados
    maestro = maestro.merge(_agregar_cosechada(anio), on=COLS_JOIN, how="left")
    maestro = maestro.merge(_agregar_costos(anio),    on=COLS_JOIN, how="left")

    return maestro


def construir_dataset_combinado() -> pd.DataFrame:
    """
    Combina ENA 2019 + ENA 2022 en un único dataset maestro.
    Las columnas exclusivas de 2022 (P229A_*) quedan NaN en filas 2019
    y se imputan con mediana en preparar_features().
    """
    df22 = construir_dataset_maestro(2022)
    df19 = construir_dataset_maestro(2019)
    combinado = pd.concat([df22, df19], ignore_index=True, sort=False)
    pos = int(combinado["tuvo_perdida"].sum())
    print(
        f"Dataset combinado 2019+2022: {len(combinado):,} UAs | "
        f"{pos:,} positivos ({pos/len(combinado)*100:.1f}%)"
    )
    return combinado


def guardar_dataset_combinado(destino: Path | None = None) -> Path:
    """Construye y persiste el dataset combinado ENA 2019+2022."""
    df = construir_dataset_combinado()
    if destino is None:
        destino = DATA_PROCESADO / "dataset_maestro_combinado.csv"
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(destino, index=False, encoding="utf-8")
    print(f"  -> {destino}")
    return destino


def guardar_dataset_maestro(anio: int = 2022, destino: Path | None = None) -> Path:
    """Construye y persiste el dataset maestro en data/procesado/."""
    df = construir_dataset_maestro(anio)

    if destino is None:
        destino = DATA_PROCESADO / f"dataset_maestro_{anio}.csv"

    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(destino, index=False, encoding="utf-8")

    pos = int(df["tuvo_perdida"].sum())
    print(
        f"Dataset maestro {anio} → {destino}\n"
        f"  {len(df):,} UAs | {pos:,} positivos ({pos/len(df)*100:.1f}%) "
        f"| {df.shape[1]} columnas"
    )
    return destino
