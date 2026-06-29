"""
Calendario de cultivos por departamento y mes (a partir de la ENA cosechada).

Para cada departamento y mes de siembra, identifica los cultivos que los
productores de esa zona siembran con más frecuencia. Es información real
(no agronómica inventada): refleja la adaptación local al clima.

Uso:
    python -m ml.data.calendario
"""
from pathlib import Path
import pandas as pd

from ml.config import DATA_LIMPIA, DATA_PROCESADO

# Archivo crudo con nombre de cultivo (P204_NOM) y mes de siembra (P206_INI_MES)
RUTA_COSECHADA = DATA_LIMPIA / "cosechada" / "02_Cap200ab.csv"
TOP_POR_MES = 6


def construir_calendario() -> pd.DataFrame:
    df = pd.read_csv(RUTA_COSECHADA, encoding="latin1", low_memory=False)
    df = df[["CCDD", "NOMBREDD", "P204_NOM", "P206_INI_MES"]].copy()
    df["mes"] = pd.to_numeric(df["P206_INI_MES"], errors="coerce")
    df = df[df["mes"].between(1, 12)]
    df["cultivo"] = df["P204_NOM"].astype(str).str.strip().str.upper()
    df = df[df["cultivo"] != ""]
    df["mes"] = df["mes"].astype(int)

    conteo = (
        df.groupby(["CCDD", "NOMBREDD", "mes", "cultivo"])
        .size().reset_index(name="siembras")
    )
    # Top N cultivos por (departamento, mes)
    conteo["rank"] = conteo.groupby(["CCDD", "mes"])["siembras"].rank(
        method="first", ascending=False)
    top = conteo[conteo["rank"] <= TOP_POR_MES].sort_values(
        ["CCDD", "mes", "siembras"], ascending=[True, True, False])
    return top[["CCDD", "NOMBREDD", "mes", "cultivo", "siembras"]].rename(
        columns={"CCDD": "ccdd", "NOMBREDD": "departamento"})


def guardar() -> Path:
    DATA_PROCESADO.mkdir(parents=True, exist_ok=True)
    cal = construir_calendario()
    ruta = DATA_PROCESADO / "calendario_cultivos.csv"
    cal.to_csv(ruta, index=False, encoding="utf-8")
    print(f"Calendario de cultivos -> {ruta.name}  ({len(cal)} filas, "
          f"{cal['ccdd'].nunique()} dptos)")
    return ruta


if __name__ == "__main__":
    guardar()
