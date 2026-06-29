"""
Configuración centralizada del proyecto CosechaIA.
Todas las rutas y parámetros se definen aquí; los módulos importan desde este archivo.
"""
from pathlib import Path

# ── Rutas base ───────────────────────────────────────────────────────────────
RAIZ = Path(__file__).resolve().parent.parent
DATA_LIMPIA = RAIZ / "data" / "Data_limpia"
DATA_PROCESADO = RAIZ / "data" / "procesado"
DATA_SENAMHI = RAIZ / "data" / "senamhi"

# ── Rutas de datos limpios ───────────────────────────────────────────────────
RUTAS_CSV = {
    # ENA 2022
    "caracteristicas_2022": DATA_LIMPIA / "caracteristicas" / "01_Cap100_1.csv",
    "parcelas_2022":        DATA_LIMPIA / "caracteristicas" / "01_Cap100_2.csv",
    "cosechada_2022":       DATA_LIMPIA / "cosechada"       / "Cosechadas_2022_Final.csv",
    "costos_2022":          DATA_LIMPIA / "costos"          / "Costos_2022_Extraido.csv",
    "perdida_2022":         DATA_LIMPIA / "perdida"         / "Perdida_ENA_2022.csv",
    # ENA 2019
    "caracteristicas_2019": DATA_LIMPIA / "caracteristicas" / "ena_2019_convertido01_Cap100_1.csv",
    "cosechada_2019":       DATA_LIMPIA / "cosechada"       / "Cosechadas_2019_Final.csv",
    "costos_2019":          DATA_LIMPIA / "costos"          / "Costos_2019_Extraido.csv",
    "perdida_2019":         DATA_LIMPIA / "perdida"         / "Perdida_ENA_2019.csv",
}

# ── Parámetros del modelo ────────────────────────────────────────────────────
SEMILLA = 42
TEST_SIZE = 0.20
CV_FOLDS = 5

# Ratio de desbalance ENA 2022 (negativos / positivos ≈ 18)
RATIO_DESBALANCE = 18

# Departamentos de alta vulnerabilidad agroclimática (Cajamarca=6, Puno=21)
DPTOS_ALTO_RIESGO = {6, 21}

# ── Columnas clave ───────────────────────────────────────────────────────────
COLS_JOIN = ["CONGLOMERADO", "NSELUA", "UA"]
COLS_GEO  = ["CCDD", "NOMBREDD", "CCPP", "NOMBREPV", "CCDI", "NOMBREDI"]

CAUSAS_PERDIDA = {
    "P224E_1": "perdida_sequia",
    "P224E_2": "perdida_helada",
    "P224E_3": "perdida_lluvia_intensa",
    "P224E_4": "perdida_granizo",
    "P224E_5": "perdida_plaga_enfermedad",
    "P224E_6": "perdida_inundacion",
    "P224E_7": "perdida_otra",
}

FEATURES_CARACT_2022 = [
    "REGION", "DOMINIO", "FACTOR",
    "P104_SUP_ha",
    "P229A_1", "P229A_2", "P229A_3",
    "P229B", "P229F",
    "P242_1", "P242_2", "P242_3", "P242_4",
    "P410A",
]

VARIABLE_OBJETIVO = "tuvo_perdida"
