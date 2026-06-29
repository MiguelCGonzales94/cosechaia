"""
Servicio de predicción — carga el modelo entrenado y el dataset maestro,
y expone operaciones de inferencia y estadísticas para la API.

El modelo y el dataset se generan con el pipeline ML (ver `pipeline.py` en la raíz).
"""
import pickle
from functools import lru_cache
from pathlib import Path

import pandas as pd

# Raíz del repo: backend/app/services/predictor.py → parents[3]
RAIZ = Path(__file__).resolve().parents[3]
DIR_PROCESADO = RAIZ / "data" / "procesado"
RUTA_MODELO = DIR_PROCESADO / "modelo_xgboost_combinado.pkl"
RUTA_MAESTRO = DIR_PROCESADO / "dataset_maestro_combinado.csv"

# Departamentos de alta vulnerabilidad agroclimática (Cajamarca=6, Puno=21)
DPTOS_ALTO_RIESGO = {6, 21}

# Umbrales de nivel de riesgo (probabilidad de pérdida)
UMBRAL_MEDIO = 0.30
UMBRAL_ALTO = 0.60

# Mapeo: nombre amigable (API) → columna del modelo
MAPEO_PERFIL = {
    "departamento_ccdd":          "CCDD",
    "region":                     "REGION",
    "dominio":                    "DOMINIO",
    "superficie_ha":              "P104_SUP_ha",
    "usa_abono_organico":         "P229A_1",
    "usa_fertilizante_quimico":   "P229A_2",
    "usa_pesticida":              "P229A_3",
    "recibio_asistencia_tecnica": "P229B",
    "recibio_capacitacion":       "P229F",
    "tiene_riego":                "P242_1",
    "tiene_credito":              "P410A",
    "num_cultivos":               "num_cultivos",
    "superficie_cosechada_ha":    "sup_cosechada_ha",
    "produccion_kg":              "prod_kg_sum",
    "usa_semilla_certificada":    "uso_semilla_cert",
    "costo_total_soles":          "costo_total_soles",
    "jornales_total":             "jornales_total",
}

# Columnas codificadas como dummy 0/1
COLS_BOOL_01 = {"P229A_1", "P229A_2", "P229A_3",
                "P242_1", "P242_2", "P242_3", "P242_4", "uso_semilla_cert"}
# Columnas codificadas 1=Sí / 2=No (formato encuesta ENA)
COLS_BOOL_12 = {"P229B", "P229F", "P410A"}


def clasificar_nivel(prob: float) -> str:
    if prob >= UMBRAL_ALTO:
        return "Alto"
    if prob >= UMBRAL_MEDIO:
        return "Medio"
    return "Bajo"


def _convertir_valor(columna: str, valor):
    """Convierte un valor del perfil al formato numérico que espera el modelo."""
    if isinstance(valor, bool):
        if columna in COLS_BOOL_12:
            return 1.0 if valor else 2.0
        return 1.0 if valor else 0.0
    return float(valor)


class ServicioPredictor:
    """Encapsula el modelo y el dataset maestro con predicciones precalculadas."""

    def __init__(self):
        if not RUTA_MODELO.exists():
            raise FileNotFoundError(
                f"Modelo no encontrado: {RUTA_MODELO}. "
                f"Ejecuta `python pipeline.py` para generarlo."
            )
        if not RUTA_MAESTRO.exists():
            raise FileNotFoundError(
                f"Dataset maestro no encontrado: {RUTA_MAESTRO}. "
                f"Ejecuta `python pipeline.py`."
            )

        with open(RUTA_MODELO, "rb") as f:
            data = pickle.load(f)
        self.modelo = data["modelo"]
        self.features = data["features"]
        self.auc_roc = float(data.get("auc_roc", 0.0))
        self.anio = data.get("anio", 2022)  # puede ser int o str "2019+2022"

        df = pd.read_csv(RUTA_MAESTRO, low_memory=False)
        df["zona_alto_riesgo"] = df["CCDD"].isin(DPTOS_ALTO_RIESGO).astype(int)

        # Matriz de features con la misma preparación que en entrenamiento
        X = df[self.features].apply(pd.to_numeric, errors="coerce")
        self.medianas = X.median()
        X = X.fillna(self.medianas)

        df["prob_perdida"] = self.modelo.predict_proba(X)[:, 1]
        df["nivel_riesgo"] = df["prob_perdida"].apply(clasificar_nivel)
        self.df = df

    # ── Estadísticas generales ───────────────────────────────────────────────
    def resumen(self) -> dict:
        df = self.df
        niveles = df["nivel_riesgo"].value_counts().to_dict()
        return {
            "anio": self.anio,
            "total_unidades": int(len(df)),
            "unidades_con_perdida_real": int(df["tuvo_perdida"].sum()),
            "tasa_perdida_real": round(float(df["tuvo_perdida"].mean()), 4),
            "auc_roc_modelo": round(self.auc_roc, 4),
            "distribucion_riesgo": {
                "Alto":  int(niveles.get("Alto", 0)),
                "Medio": int(niveles.get("Medio", 0)),
                "Bajo":  int(niveles.get("Bajo", 0)),
            },
            "total_departamentos": int(df["NOMBREDD"].nunique()),
        }

    # ── Riesgo por departamento ──────────────────────────────────────────────
    def por_departamento(self) -> list[dict]:
        df = self.df
        agg = (
            df.groupby(["CCDD", "NOMBREDD"])
            .agg(
                total_unidades=("tuvo_perdida", "size"),
                prob_media=("prob_perdida", "mean"),
                tasa_perdida_real=("tuvo_perdida", "mean"),
                riesgo_alto=("nivel_riesgo", lambda s: (s == "Alto").sum()),
            )
            .reset_index()
        )
        agg = agg.sort_values("prob_media", ascending=False)
        return [
            {
                "ccdd": int(r.CCDD),
                "departamento": r.NOMBREDD,
                "total_unidades": int(r.total_unidades),
                "prob_media": round(float(r.prob_media), 4),
                "tasa_perdida_real": round(float(r.tasa_perdida_real), 4),
                "unidades_riesgo_alto": int(r.riesgo_alto),
                "pct_riesgo_alto": round(float(r.riesgo_alto / r.total_unidades), 4),
            }
            for r in agg.itertuples()
        ]

    # ── Predicción para un perfil ────────────────────────────────────────────
    def predecir(self, perfil: dict) -> dict:
        """
        perfil: dict con nombres amigables (ver MAPEO_PERFIL). Los campos
        ausentes se imputan con la mediana del dataset de entrenamiento.
        """
        fila = self.medianas.copy()

        for amigable, columna in MAPEO_PERFIL.items():
            valor = perfil.get(amigable)
            if valor is not None and columna in fila.index:
                fila[columna] = _convertir_valor(columna, valor)

        # zona_alto_riesgo se deriva del departamento
        ccdd = perfil.get("departamento_ccdd")
        if ccdd is not None and "zona_alto_riesgo" in fila.index:
            fila["zona_alto_riesgo"] = 1.0 if int(ccdd) in DPTOS_ALTO_RIESGO else 0.0

        X = pd.DataFrame([fila])[self.features]
        prob = float(self.modelo.predict_proba(X)[:, 1][0])
        nivel = clasificar_nivel(prob)

        return {
            "probabilidad_perdida": round(prob, 4),
            "nivel_riesgo": nivel,
            "interpretacion": self._interpretar(nivel, prob),
        }

    @staticmethod
    def _interpretar(nivel: str, prob: float) -> str:
        pct = round(prob * 100, 1)
        if nivel == "Alto":
            return (f"Riesgo ALTO ({pct}%). Productor prioritario para "
                    f"asistencia técnica y medidas preventivas.")
        if nivel == "Medio":
            return (f"Riesgo MEDIO ({pct}%). Se recomienda monitoreo y "
                    f"acceso a información agroclimática.")
        return f"Riesgo BAJO ({pct}%). Perfil con menor probabilidad de pérdida."

    # ── Importancia de variables ─────────────────────────────────────────────
    def importancia_features(self) -> list[dict]:
        modelo = self.modelo
        if hasattr(modelo, "named_steps"):
            modelo = modelo.named_steps.get("clf", modelo)
        if not hasattr(modelo, "feature_importances_"):
            return []

        inverso = {v: k for k, v in MAPEO_PERFIL.items()}
        serie = (
            pd.Series(modelo.feature_importances_, index=self.features)
            .sort_values(ascending=False)
        )
        return [
            {
                "variable": col,
                "nombre_amigable": inverso.get(col, col),
                "importancia": round(float(imp), 4),
            }
            for col, imp in serie.items()
        ]


@lru_cache(maxsize=1)
def obtener_predictor() -> ServicioPredictor:
    """Singleton del servicio predictor (carga modelo y dataset una sola vez)."""
    return ServicioPredictor()
