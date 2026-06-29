"""
Ingesta de datos climáticos para la capa de alerta temprana de CosechaIA.

FUENTE: Open-Meteo (https://open-meteo.com) — API meteorológica gratuita y sin
clave, basada en modelos globales (GFS/ECMWF). NO es SENAMHI oficial; se usa como
fuente programática de pronóstico porque SENAMHI no expone una API pública de
pronósticos. Para el informe académico, citar como "Open-Meteo".

Si en el futuro se obtienen datos oficiales de SENAMHI, reemplazar
`descargar_pronostico()` manteniendo el mismo formato de salida.

Uso:
    python -m ml.data.clima            # descarga y guarda en data/senamhi/
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

import pandas as pd

from ml.config import DATA_SENAMHI

API_URL = "https://api.open-meteo.com/v1/forecast"

# Capitales departamentales (CCDD INEI 1-25) con coordenadas.
# Granularidad departamental: representa la zona, no cada parcela.
ESTACIONES = [
    (1,  "AMAZONAS",       -6.23,  -77.87),
    (2,  "ANCASH",         -9.53,  -77.53),
    (3,  "APURIMAC",      -13.63,  -72.88),
    (4,  "AREQUIPA",      -16.40,  -71.54),
    (5,  "AYACUCHO",      -13.16,  -74.22),
    (6,  "CAJAMARCA",      -7.16,  -78.51),
    (7,  "CALLAO",        -12.06,  -77.14),
    (8,  "CUSCO",         -13.53,  -71.97),
    (9,  "HUANCAVELICA",  -12.79,  -74.97),
    (10, "HUANUCO",        -9.93,  -76.24),
    (11, "ICA",           -14.07,  -75.73),
    (12, "JUNIN",         -12.07,  -75.21),
    (13, "LA LIBERTAD",    -8.11,  -79.03),
    (14, "LAMBAYEQUE",     -6.77,  -79.84),
    (15, "LIMA",          -12.05,  -77.04),
    (16, "LORETO",         -3.75,  -73.25),
    (17, "MADRE DE DIOS", -12.59,  -69.18),
    (18, "MOQUEGUA",      -17.19,  -70.93),
    (19, "PASCO",         -10.68,  -76.26),
    (20, "PIURA",          -5.19,  -80.63),
    (21, "PUNO",          -15.84,  -70.02),
    (22, "SAN MARTIN",     -6.03,  -76.97),
    (23, "TACNA",         -18.01,  -70.25),
    (24, "TUMBES",         -3.57,  -80.46),
    (25, "UCAYALI",        -8.38,  -74.55),
]

# Umbrales de alerta agroclimática
UMBRAL_HELADA_C = 2.0           # min temp ≤ 2°C → riesgo de helada
UMBRAL_LLUVIA_INTENSA_MM = 25.0  # precip diaria ≥ 25mm → lluvia intensa
UMBRAL_SEQUIA_MM = 1.0           # precip semanal < 1mm → déficit hídrico


def descargar_pronostico(dias: int = 7) -> pd.DataFrame:
    """
    Descarga el pronóstico diario para todas las capitales departamentales
    en una sola llamada (Open-Meteo admite múltiples coordenadas).
    Devuelve un DataFrame: una fila por departamento × día.
    """
    lats = ",".join(str(e[2]) for e in ESTACIONES)
    lons = ",".join(str(e[3]) for e in ESTACIONES)
    params = {
        "latitude": lats,
        "longitude": lons,
        "daily": "temperature_2m_min,temperature_2m_max,precipitation_sum",
        "forecast_days": dias,
        "timezone": "America/Lima",
    }
    url = f"{API_URL}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    # Con múltiples coordenadas, Open-Meteo devuelve una lista
    bloques = data if isinstance(data, list) else [data]

    filas = []
    for (ccdd, dpto, lat, lon), bloque in zip(ESTACIONES, bloques):
        d = bloque["daily"]
        for i, fecha in enumerate(d["time"]):
            filas.append({
                "ccdd": ccdd,
                "departamento": dpto,
                "latitud": lat,
                "longitud": lon,
                "fecha": fecha,
                "temp_min": d["temperature_2m_min"][i],
                "temp_max": d["temperature_2m_max"][i],
                "precipitacion_mm": d["precipitation_sum"][i],
            })
    return pd.DataFrame(filas)


def evaluar_alertas_clima(df: pd.DataFrame) -> pd.DataFrame:
    """
    Resume el pronóstico por departamento y marca banderas de alerta climática.
    """
    resumen = (
        df.groupby(["ccdd", "departamento"])
        .agg(
            temp_min_semana=("temp_min", "min"),
            temp_max_semana=("temp_max", "max"),
            precip_total_semana=("precipitacion_mm", "sum"),
            precip_max_dia=("precipitacion_mm", "max"),
        )
        .reset_index()
    )
    resumen["alerta_helada"] = (resumen["temp_min_semana"] <= UMBRAL_HELADA_C).astype(int)
    resumen["alerta_lluvia_intensa"] = (resumen["precip_max_dia"] >= UMBRAL_LLUVIA_INTENSA_MM).astype(int)
    resumen["alerta_sequia"] = (resumen["precip_total_semana"] < UMBRAL_SEQUIA_MM).astype(int)
    return resumen


def descargar_y_guardar(dias: int = 7) -> dict:
    """Descarga el pronóstico, evalúa alertas y guarda CSVs en data/senamhi/."""
    DATA_SENAMHI.mkdir(parents=True, exist_ok=True)

    df = descargar_pronostico(dias)
    resumen = evaluar_alertas_clima(df)

    ruta_detalle = DATA_SENAMHI / "clima_pronostico.csv"
    ruta_resumen = DATA_SENAMHI / "clima_alertas.csv"
    df.to_csv(ruta_detalle, index=False, encoding="utf-8")
    resumen.to_csv(ruta_resumen, index=False, encoding="utf-8")

    n_helada = int(resumen["alerta_helada"].sum())
    n_lluvia = int(resumen["alerta_lluvia_intensa"].sum())
    n_sequia = int(resumen["alerta_sequia"].sum())
    print(
        f"Clima descargado (Open-Meteo) -> {ruta_detalle.name}, {ruta_resumen.name}\n"
        f"  {len(df)} filas ({len(ESTACIONES)} dptos x {dias} dias)\n"
        f"  Alertas: helada={n_helada} | lluvia intensa={n_lluvia} | sequia={n_sequia}"
    )
    return {"detalle": str(ruta_detalle), "resumen": str(ruta_resumen)}


if __name__ == "__main__":
    descargar_y_guardar()
