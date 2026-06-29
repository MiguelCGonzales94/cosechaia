"""
Servicio estacional: combina la climatología mensual (helada/sequía) con el
calendario de cultivos por departamento, para el simulador.
"""
from functools import lru_cache
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[3]
RUTA_CLIMA = RAIZ / "data" / "senamhi" / "clima_estacional.csv"
RUTA_CALENDARIO = RAIZ / "data" / "entrada" / "calendario_cultivos.csv"

MESES = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
         "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]


def _verdict(helada: int, sequia: int) -> str:
    if helada and sequia:
        return "Riesgo alto: heladas y sequía"
    if helada:
        return "Alerta de heladas"
    if sequia:
        return "Mes seco: requiere riego"
    return "Condiciones favorables"


class ServicioEstacional:
    def __init__(self):
        self.clima = pd.read_csv(RUTA_CLIMA) if RUTA_CLIMA.exists() else pd.DataFrame()
        self.cal = pd.read_csv(RUTA_CALENDARIO) if RUTA_CALENDARIO.exists() else pd.DataFrame()

    def por_departamento(self, ccdd: int) -> dict:
        clima_d = self.clima[self.clima["ccdd"] == ccdd].sort_values("mes")
        cal_d = self.cal[self.cal["ccdd"] == ccdd] if not self.cal.empty else pd.DataFrame()

        departamento = (
            clima_d["departamento"].iloc[0] if not clima_d.empty
            else (cal_d["departamento"].iloc[0] if not cal_d.empty else str(ccdd))
        )

        meses = []
        for m in range(1, 13):
            fila = clima_d[clima_d["mes"] == m]
            if not fila.empty:
                r = fila.iloc[0]
                helada, sequia = int(r["riesgo_helada"]), int(r["riesgo_sequia"])
                clima_info = {
                    "pct_dias_helada": float(r["pct_dias_helada"]),
                    "temp_min_prom": float(r["temp_min_prom"]),
                    "precip_prom_mensual": float(r["precip_prom_mensual"]),
                    "riesgo_helada": helada,
                    "riesgo_sequia": sequia,
                }
            else:
                helada = sequia = 0
                clima_info = {"pct_dias_helada": 0, "temp_min_prom": None,
                              "precip_prom_mensual": None, "riesgo_helada": 0, "riesgo_sequia": 0}

            cultivos = (
                cal_d[cal_d["mes"] == m]["cultivo"].tolist() if not cal_d.empty else []
            )
            meses.append({
                "mes": m,
                "nombre": MESES[m],
                **clima_info,
                "verdict": _verdict(helada, sequia),
                "cultivos": cultivos,
            })

        return {"ccdd": ccdd, "departamento": departamento, "meses": meses}


@lru_cache(maxsize=1)
def obtener_estacional() -> ServicioEstacional:
    return ServicioEstacional()
