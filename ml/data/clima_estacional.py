"""
Climatología estacional (mes a mes) por departamento para CosechaIA.

Calcula, a partir del histórico de Open-Meteo (últimos años), en qué MESES del año
hay mayor riesgo de helada y de déficit de lluvia (sequía) en cada departamento.
Esto permite anticipar: "Puno entra en temporada de heladas en mayo-agosto".

FUENTE: Open-Meteo Archive API (https://open-meteo.com). NO es SENAMHI oficial.

Uso:
    python -m ml.data.clima_estacional
"""
import json
import urllib.parse
import urllib.request
from datetime import date

import pandas as pd

from ml.config import DATA_SENAMHI
from ml.data.clima import ESTACIONES, UMBRAL_HELADA_C

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"

MESES = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
         "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

# Un mes se considera de riesgo si...
UMBRAL_PCT_HELADA = 20.0       # ≥20% de los días del mes con helada
UMBRAL_PRECIP_SECA_MM = 15.0   # precipitación media mensual < 15mm → mes seco


def descargar_climatologia(anios_atras: int = 3) -> pd.DataFrame:
    """Descarga el histórico diario (temp_min, precipitación) de todas las capitales."""
    anio_fin = date.today().year - 1          # último año completo
    anio_ini = anio_fin - anios_atras + 1
    start, end = f"{anio_ini}-01-01", f"{anio_fin}-12-31"

    lats = ",".join(str(e[2]) for e in ESTACIONES)
    lons = ",".join(str(e[3]) for e in ESTACIONES)
    params = {
        "latitude": lats, "longitude": lons,
        "start_date": start, "end_date": end,
        "daily": "temperature_2m_min,precipitation_sum",
        "timezone": "America/Lima",
    }
    url = f"{ARCHIVE_URL}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    bloques = data if isinstance(data, list) else [data]

    filas = []
    for (ccdd, dpto, lat, lon), bloque in zip(ESTACIONES, bloques):
        d = bloque["daily"]
        for fecha, tmin, prec in zip(d["time"], d["temperature_2m_min"], d["precipitation_sum"]):
            filas.append({
                "ccdd": ccdd, "departamento": dpto, "fecha": fecha,
                "mes": int(fecha[5:7]),
                "temp_min": tmin,
                "precipitacion_mm": prec if prec is not None else 0.0,
            })
    return pd.DataFrame(filas)


def calcular_estacionalidad(df: pd.DataFrame) -> pd.DataFrame:
    """Agrega por departamento × mes y marca meses de riesgo."""
    df = df.copy()
    df["es_dia_helada"] = (df["temp_min"] <= UMBRAL_HELADA_C).astype(int)

    g = (
        df.groupby(["ccdd", "departamento", "mes"])
        .agg(
            dias=("es_dia_helada", "size"),
            dias_helada=("es_dia_helada", "sum"),
            temp_min_prom=("temp_min", "mean"),
            precip_prom_mensual=("precipitacion_mm", "sum"),
        )
        .reset_index()
    )
    # precip_prom_mensual es la suma total del periodo; pasar a promedio por año
    n_anios = df["fecha"].str[:4].nunique()
    g["precip_prom_mensual"] = (g["precip_prom_mensual"] / n_anios).round(1)
    g["pct_dias_helada"] = (100 * g["dias_helada"] / g["dias"]).round(0)
    g["temp_min_prom"] = g["temp_min_prom"].round(1)
    g["nombre_mes"] = g["mes"].map(lambda m: MESES[m])

    g["riesgo_helada"] = (g["pct_dias_helada"] >= UMBRAL_PCT_HELADA).astype(int)
    g["riesgo_sequia"] = (g["precip_prom_mensual"] < UMBRAL_PRECIP_SECA_MM).astype(int)
    return g[["ccdd", "departamento", "mes", "nombre_mes", "pct_dias_helada",
              "temp_min_prom", "precip_prom_mensual", "riesgo_helada", "riesgo_sequia"]]


def resumen_temporadas(estacional: pd.DataFrame) -> pd.DataFrame:
    """Lista los meses de helada y de sequía por departamento (texto legible)."""
    filas = []
    for (ccdd, dpto), sub in estacional.groupby(["ccdd", "departamento"]):
        meses_h = [MESES[m] for m in sub[sub.riesgo_helada == 1]["mes"]]
        meses_s = [MESES[m] for m in sub[sub.riesgo_sequia == 1]["mes"]]
        filas.append({
            "ccdd": ccdd, "departamento": dpto,
            "meses_helada": ", ".join(meses_h) or "—",
            "meses_sequia": ", ".join(meses_s) or "—",
        })
    return pd.DataFrame(filas)


def descargar_y_guardar(anios_atras: int = 3) -> dict:
    DATA_SENAMHI.mkdir(parents=True, exist_ok=True)
    df = descargar_climatologia(anios_atras)
    estacional = calcular_estacionalidad(df)
    resumen = resumen_temporadas(estacional)

    r1 = DATA_SENAMHI / "clima_estacional.csv"
    r2 = DATA_SENAMHI / "clima_temporadas.csv"
    estacional.to_csv(r1, index=False, encoding="utf-8")
    resumen.to_csv(r2, index=False, encoding="utf-8")

    print(f"Climatologia estacional guardada -> {r1.name}, {r2.name}")
    print(f"  {len(estacional)} filas (25 dptos x 12 meses), base: ultimos {anios_atras} anios")
    return {"estacional": str(r1), "temporadas": str(r2)}


if __name__ == "__main__":
    descargar_y_guardar()
