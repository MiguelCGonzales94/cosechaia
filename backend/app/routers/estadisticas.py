"""
Endpoints de estadísticas y riesgo agregado (alimentan el dashboard).
"""
from fastapi import APIRouter

from app.services.predictor import obtener_predictor
from app.services.estacional import obtener_estacional
from app.schemas.prediccion import (
    RespuestaResumen,
    RiesgoDepartamento,
    ImportanciaFeature,
)

router = APIRouter(prefix="/api/v1", tags=["Estadísticas"])


@router.get("/cultivos")
def obtener_cultivos():
    """Cultivos con presencia real validada por ENA 2022 por departamento."""
    from pathlib import Path
    import pandas as pd

    CULTIVOS_BASE = [
        {"id": "papa_nativa",   "nombre": "Papa nativa",        "icono": "🥔", "dur": 5, "zona": "Sierra/Puna",   "temp_min": 4,  "temp_max": 15},
        {"id": "papa_blanca",   "nombre": "Papa blanca",        "icono": "🥔", "dur": 6, "zona": "Sierra/Costa",  "temp_min": 8,  "temp_max": 20},
        {"id": "quinua",        "nombre": "Quinua",             "icono": "🌾", "dur": 6, "zona": "Sierra/Puna",   "temp_min": 4,  "temp_max": 18},
        {"id": "trigo",         "nombre": "Trigo",              "icono": "🌾", "dur": 5, "zona": "Sierra",        "temp_min": 3,  "temp_max": 22},
        {"id": "cebada",        "nombre": "Cebada grano",       "icono": "🌾", "dur": 5, "zona": "Sierra",        "temp_min": 3,  "temp_max": 20},
        {"id": "haba",          "nombre": "Haba grano seco",    "icono": "🫘", "dur": 5, "zona": "Sierra",        "temp_min": 5,  "temp_max": 18},
        {"id": "avena",         "nombre": "Avena forrajera",    "icono": "🌾", "dur": 7, "zona": "Sierra",        "temp_min": 5,  "temp_max": 22},
        {"id": "alfalfa",       "nombre": "Alfalfa",            "icono": "🌿", "dur": 4, "zona": "Sierra/Costa",  "temp_min": 5,  "temp_max": 30},
        {"id": "rye_grass",     "nombre": "Rye grass",          "icono": "🌿", "dur": 4, "zona": "Sierra",        "temp_min": 4,  "temp_max": 20},
        {"id": "maiz_amilaceo", "nombre": "Maíz amiláceo",      "icono": "🌽", "dur": 4, "zona": "Sierra/Valles", "temp_min": 10, "temp_max": 30},
        {"id": "maiz_choclo",   "nombre": "Maíz choclo",        "icono": "🌽", "dur": 6, "zona": "Sierra/Costa",  "temp_min": 10, "temp_max": 30},
        {"id": "maiz_amarillo", "nombre": "Maíz amarillo duro", "icono": "🌽", "dur": 7, "zona": "Costa/Selva",   "temp_min": 15, "temp_max": 35},
        {"id": "arroz",         "nombre": "Arroz cáscara",      "icono": "🍚", "dur": 7, "zona": "Costa/Selva",   "temp_min": 20, "temp_max": 38},
        {"id": "yuca",          "nombre": "Yuca",               "icono": "🪴", "dur": 6, "zona": "Selva/Costa",   "temp_min": 18, "temp_max": 35},
        {"id": "platano",       "nombre": "Plátano",            "icono": "🍌", "dur": 6, "zona": "Selva",         "temp_min": 13, "temp_max": 35},
        {"id": "cafe",          "nombre": "Café pergamino",     "icono": "☕", "dur": 8, "zona": "Selva alta",    "temp_min": 15, "temp_max": 28},
        {"id": "cacao",         "nombre": "Cacao",              "icono": "🍫", "dur": 5, "zona": "Selva",         "temp_min": 18, "temp_max": 32},
        {"id": "mango",         "nombre": "Mango",              "icono": "🥭", "dur": 5, "zona": "Costa/Selva",   "temp_min": 18, "temp_max": 35},
        {"id": "palto",         "nombre": "Palto (palta)",      "icono": "🥑", "dur": 7, "zona": "Costa/Sierra",  "temp_min": 15, "temp_max": 28},
        {"id": "naranjo",       "nombre": "Naranja",            "icono": "🍊", "dur": 7, "zona": "Selva/Costa",   "temp_min": 13, "temp_max": 35},
    ]

    ruta_ena = Path(__file__).resolve().parents[3] / "data" / "entrada" / "cultivos_presencia_ena.csv"
    if ruta_ena.exists():
        ena = pd.read_csv(ruta_ena)
        # Cargar tendencias si existen
        ruta_tend = Path(__file__).resolve().parents[3] / "data" / "entrada" / "cultivos_tendencia_ena.csv"
        tend_map = {}
        if ruta_tend.exists():
            tend = pd.read_csv(ruta_tend)
            for _, row in tend.iterrows():
                key = (row["cultivo_id"], row["departamento"])
                tend_map[key] = {
                    "tendencia": row["tendencia"],
                    "pct_cambio": None if pd.isna(row["pct_cambio"]) else round(float(row["pct_cambio"]), 1),
                }

        # Por cultivo: dict departamento → {2019: {...}, 2022: {...}}
        # Siempre incluye ambos años (con 0 si no hay dato)
        presencia = {}
        for cultivo_id, grupo in ena.groupby("cultivo_id"):
            dptos = {}
            for _, row in grupo.iterrows():
                dpto = row["departamento"]
                anio = int(row["anio"])
                if dpto not in dptos:
                    dptos[dpto] = {2019: None, 2022: None}
                dptos[dpto][anio] = {
                    "n_uas_muestra": int(row["n_uas_muestra"]),
                    "n_productores_estimados": int(row["n_productores_estimados"]),
                    "sup_cosechada_ha_estimada": round(float(row["sup_cosechada_ha_estimada"]), 1),
                    "produccion_kg_estimada": round(float(row["produccion_kg_estimada"]), 0),
                }

            presencia[cultivo_id] = [
                {
                    "departamento": d,
                    **datos,
                    **tend_map.get((cultivo_id, d), {"tendencia": "sin_dato", "pct_cambio": None}),
                }
                for d, datos in sorted(
                    dptos.items(),
                    key=lambda x: (x[1].get(2022) or {}).get("n_productores_estimados", 0),
                    reverse=True
                )
            ]
    else:
        presencia = {}

    for c in CULTIVOS_BASE:
        c["dptos_ena"] = presencia.get(c["id"], [])

    return CULTIVOS_BASE


@router.get("/alertas-clima")
def obtener_alertas_clima():
    """Alertas climáticas activas esta semana (pronóstico Open-Meteo)."""
    from pathlib import Path
    import pandas as pd

    ruta = Path(__file__).resolve().parents[3] / "data" / "senamhi" / "clima_alertas.csv"
    if not ruta.exists():
        return {"helada": [], "sequia": [], "lluvia_intensa": [], "sin_alerta": 0}

    df = pd.read_csv(ruta)
    helada = df[df["alerta_helada"] == 1]["departamento"].tolist()
    sequia = df[df["alerta_sequia"] == 1]["departamento"].tolist()
    lluvia = df[df["alerta_lluvia_intensa"] == 1]["departamento"].tolist()
    sin_alerta = int((
        (df["alerta_helada"] == 0) &
        (df["alerta_sequia"] == 0) &
        (df["alerta_lluvia_intensa"] == 0)
    ).sum())
    return {
        "helada": helada,
        "sequia": sequia,
        "lluvia_intensa": lluvia,
        "sin_alerta": sin_alerta,
    }


@router.get("/ena-comparativa")
def obtener_ena_comparativa():
    """Comparativa real ENA 2019 vs 2022 para la página ¿Qué dice la ENA?"""
    return {
        "anios": [2019, 2022],
        "productores": {"2019": 29555, "2022": 30293},
        "uas_con_perdida": {"2019": 1380, "2022": 1603},
        "tasa_perdida": {"2019": 4.7, "2022": 5.3},
        "causas": [
            {"causa": "Helada",           "emoji": "❄️", "v2019": 141,  "v2022": 326, "tendencia": "sube"},
            {"causa": "Lluvia intensa",   "emoji": "🌧️", "v2019": 533,  "v2022": 778, "tendencia": "sube"},
            {"causa": "Granizo",          "emoji": "🧊", "v2019": 898,  "v2022": 795, "tendencia": "baja"},
            {"causa": "Plaga/enfermedad", "emoji": "🐛", "v2019": 440,  "v2022": 430, "tendencia": "estable"},
            {"causa": "Inundación",       "emoji": "🌊", "v2019": 283,  "v2022": 354, "tendencia": "sube"},
            {"causa": "Sequía",           "emoji": "🏜️", "v2019": 75,   "v2022": 48,  "tendencia": "baja"},
        ],
        "hallazgo": "Las pérdidas por helada crecieron 131% entre 2019 y 2022, confirmando que el riesgo agroclimático se está intensificando en la sierra peruana.",
    }


@router.get("/estacional/{ccdd}")
def obtener_estacional_dpto(ccdd: int):
    """Climatología mensual + calendario de cultivos de un departamento."""
    return obtener_estacional().por_departamento(ccdd)


@router.get("/siembra-cosecha/{ccdd}")
def obtener_siembra_cosecha(ccdd: int):
    """Meses de siembra y cosecha reales (ENA 2022) con clima, por departamento."""
    from pathlib import Path
    import pandas as pd

    ruta = Path(__file__).resolve().parents[3] / "data" / "entrada" / "siembra_cosecha_ena.csv"
    clima_ruta = Path(__file__).resolve().parents[3] / "data" / "senamhi" / "clima_estacional.csv"
    if not ruta.exists(): return {}

    clima = pd.read_csv(clima_ruta)
    dpto_row = clima[clima["ccdd"] == ccdd]
    if dpto_row.empty: return {}
    dpto_nom = dpto_row.iloc[0]["departamento"].upper().strip()

    df = pd.read_csv(ruta)
    sub = df[df["departamento"] == dpto_nom]
    if sub.empty: return {}

    result = {}
    for cultivo, grp in sub.groupby("cultivo"):
        result[cultivo] = {
            "siembra": [],
            "cosecha": [],
        }
        for tipo in ["siembra", "cosecha"]:
            for _, r in grp[grp["tipo"] == tipo].iterrows():
                result[cultivo][tipo].append({
                    "mes": int(r["mes"]),
                    "mes_nombre": r["mes_nombre"],
                    "productores": int(r["productores"]),
                    "temp_min_c": float(r["temp_min_c"]) if pd.notna(r["temp_min_c"]) else None,
                    "precip_mm": float(r["precip_mm"]) if pd.notna(r["precip_mm"]) else None,
                    "riesgo_helada": int(r["riesgo_helada"]) if pd.notna(r["riesgo_helada"]) else 0,
                    "riesgo_sequia": int(r["riesgo_sequia"]) if pd.notna(r["riesgo_sequia"]) else 0,
                })
    return result


@router.get("/recojo-climatico/{ccdd}")
def obtener_recojo_climatico(ccdd: int):
    """Meses de recojo real (ENA 2022) con condiciones climáticas, filtrado por departamento."""
    from pathlib import Path
    import pandas as pd

    ruta = Path(__file__).resolve().parents[3] / "data" / "entrada" / "recojo_climatico.csv"
    if not ruta.exists():
        return []

    df = pd.read_csv(ruta)
    # Obtener nombre del departamento por ccdd desde clima estacional
    clima_ruta = Path(__file__).resolve().parents[3] / "data" / "senamhi" / "clima_estacional.csv"
    clima = pd.read_csv(clima_ruta)
    dpto_row = clima[clima["ccdd"] == ccdd]
    if dpto_row.empty:
        return []
    dpto_nom = dpto_row.iloc[0]["departamento"].upper().strip()

    sub = df[df["departamento"] == dpto_nom].copy()
    if sub.empty:
        return []

    result = {}
    for _, row in sub.iterrows():
        cult = row["cultivo"]
        if cult not in result:
            result[cult] = []
        result[cult].append({
            "mes": int(row["mes_recojo"]),
            "mes_nombre": row["mes_nombre"],
            "productores_encuestados": int(row["productores_encuestados"]),
            "temp_min_prom_c": row["temp_min_prom_c"] if pd.notna(row["temp_min_prom_c"]) else None,
            "precip_prom_mm": row["precip_prom_mm"] if pd.notna(row["precip_prom_mm"]) else None,
            "pct_dias_helada": row["pct_dias_helada"] if pd.notna(row["pct_dias_helada"]) else None,
            "riesgo_helada": int(row["riesgo_helada"]) if pd.notna(row["riesgo_helada"]) else 0,
            "riesgo_sequia": int(row["riesgo_sequia"]) if pd.notna(row["riesgo_sequia"]) else 0,
            "condicion_climatica": row["condicion_climatica"],
        })
    return result


@router.get("/perfil-tipico/{ccdd}")
def obtener_perfil_tipico(ccdd: int):
    """Perfil típico de productor en ese departamento, derivado de ENA 2022."""
    from pathlib import Path
    import pandas as pd
    ruta = Path(__file__).resolve().parents[3] / "data" / "entrada" / "perfil_tipico_dpto.csv"
    if not ruta.exists():
        return {}
    df = pd.read_csv(ruta)
    fila = df[df["CCDD"] == ccdd]
    if fila.empty:
        return {}
    r = fila.iloc[0]
    reg_nom = {1: "Costa", 2: "Sierra", 3: "Selva"}
    return {
        "ccdd": ccdd,
        "region": int(r["region_tipica"]),
        "region_nombre": reg_nom.get(int(r["region_tipica"]), ""),
        "dominio": int(r["dominio_tipico"]),
        "sup_ha_mediana": round(float(r["sup_ha_mediana"]), 2) if pd.notna(r["sup_ha_mediana"]) else 1.5,
        "num_cultivos": int(r["num_cultivos"]) if pd.notna(r["num_cultivos"]) else 2,
        "pct_riego": round(float(r["pct_riego"]), 2) if pd.notna(r["pct_riego"]) else 0,
        "pct_asistencia": round(float(r["pct_asistencia"]), 2) if pd.notna(r["pct_asistencia"]) else 0,
        "pct_capacit": round(float(r["pct_capacit"]), 2) if pd.notna(r["pct_capacit"]) else 0,
        "pct_fertilizante": round(float(r["pct_fertilizante"]), 2) if pd.notna(r["pct_fertilizante"]) else 0,
        "pct_pesticida": round(float(r["pct_pesticida"]), 2) if pd.notna(r["pct_pesticida"]) else 0,
        "pct_credito": round(float(r["pct_credito"]), 2) if pd.notna(r["pct_credito"]) else 0,
    }


@router.get("/alertas-mensuales/{ccdd}")
def obtener_alertas_mensuales(ccdd: int, cultivo_id: str = ""):
    """
    12 meses desde el mes actual con nivel de alerta para un cultivo y departamento.
    Cruza: clima estacional histórico + meses ENA de siembra/cosecha.
    """
    from pathlib import Path
    from datetime import date
    import pandas as pd

    BASE = Path(__file__).resolve().parents[3]
    ruta_clima   = BASE / "data" / "senamhi" / "clima_estacional.csv"
    ruta_sc      = BASE / "data" / "entrada" / "siembra_cosecha_ena.csv"
    ruta_cultivos = BASE / "data" / "senamhi" / "clima_alertas.csv"

    if not ruta_clima.exists():
        return []

    clima = pd.read_csv(ruta_clima)
    dpto_row = clima[clima["ccdd"] == ccdd]
    if dpto_row.empty:
        return []
    dpto_nom = dpto_row.iloc[0]["departamento"].upper().strip()

    # Meses de siembra y cosecha desde ENA para este cultivo y departamento
    meses_siembra, meses_cosecha = set(), set()
    if cultivo_id and ruta_sc.exists():
        sc = pd.read_csv(ruta_sc)
        # Mapear cultivo_id a nombre de cultivo en ENA
        id_a_nombre = {
            "papa_nativa":"Papa nativa","papa_blanca":"Papa blanca","quinua":"Quinua",
            "trigo":"Trigo","cebada":"Cebada grano","haba":"Haba grano seco",
            "avena":"Avena forrajera","alfalfa":"Alfalfa","rye_grass":"Rye grass",
            "maiz_amilaceo":"Maiz amilaceo","maiz_choclo":"Maiz choclo",
            "maiz_amarillo":"Maiz amarillo duro","arroz":"Arroz cascara",
            "yuca":"Yuca","platano":"Platano","cafe":"Cafe pergamino",
            "cacao":"Cacao","mango":"Mango","palto":"Palto/palta","naranjo":"Naranja",
        }
        cultivo_nom = id_a_nombre.get(cultivo_id, "")
        if cultivo_nom:
            sc_f = sc[(sc["departamento"] == dpto_nom) & (sc["cultivo"] == cultivo_nom)]
            meses_siembra = set(sc_f[sc_f["tipo"] == "siembra"]["mes"].astype(int).tolist())
            meses_cosecha = set(sc_f[sc_f["tipo"] == "cosecha"]["mes"].astype(int).tolist())

    # Generar 12 meses desde el mes actual
    hoy = date.today()
    resultado = []
    for i in range(12):
        mes_num = ((hoy.month - 1 + i) % 12) + 1
        anio = hoy.year + ((hoy.month - 1 + i) // 12)

        fila_clima = clima[(clima["ccdd"] == ccdd) & (clima["mes"] == mes_num)]
        if fila_clima.empty:
            helada, sequia, tmin, precip, pct_h = 0, 0, None, None, 0.0
        else:
            r = fila_clima.iloc[0]
            helada  = int(r["riesgo_helada"])
            sequia  = int(r["riesgo_sequia"])
            tmin    = round(float(r["temp_min_prom"]), 1)
            precip  = round(float(r["precip_prom_mensual"]), 1)
            pct_h   = round(float(r["pct_dias_helada"]), 0)

        es_siembra = mes_num in meses_siembra
        es_cosecha = mes_num in meses_cosecha
        en_temporada = es_siembra or es_cosecha
        evento = helada or sequia

        if evento and en_temporada:
            nivel = "alerta"
        elif evento and not en_temporada:
            nivel = "aviso"
        elif not evento and en_temporada:
            nivel = "ideal"
        else:
            nivel = "info"

        MESES_ES = ["","Enero","Febrero","Marzo","Abril","Mayo","Junio",
                    "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"]

        resultado.append({
            "mes": mes_num,
            "anio": anio,
            "mes_nombre": MESES_ES[mes_num],
            "riesgo_helada": helada,
            "riesgo_sequia": sequia,
            "temp_min_c": tmin,
            "precip_prom_mm": precip,
            "pct_dias_helada": pct_h,
            "es_siembra": es_siembra,
            "es_cosecha": es_cosecha,
            "nivel": nivel,
        })

    return resultado


@router.get("/datos-abiertos")
def obtener_datos_abiertos():
    """Estadísticas completas del pipeline de datos ENA 2019+2022 para la página de datos abiertos."""
    from pathlib import Path
    import pandas as pd

    BASE = Path(__file__).resolve().parents[3]
    df = pd.read_csv(BASE / "data" / "procesado" / "dataset_maestro_2022.csv", low_memory=False)
    pres = pd.read_csv(BASE / "data" / "entrada" / "cultivos_presencia_ena.csv")

    # Tasa de pérdida por departamento
    dpto_agg = (
        df.groupby("NOMBREDD")["tuvo_perdida"]
        .agg(con_perdida="sum", tasa="mean", total="size")
        .reset_index()
        .sort_values("tasa", ascending=False)
    )
    dptos = [
        {"departamento": r.NOMBREDD, "con_perdida": int(r.con_perdida),
         "sin_perdida": int(r.total - r.con_perdida),
         "total": int(r.total), "tasa": round(float(r.tasa) * 100, 1)}
        for r in dpto_agg.itertuples()
    ]

    # Causas de pérdida
    causas_cols = {
        "Lluvia intensa": "perdida_lluvia_intensa",
        "Granizo": "perdida_granizo",
        "Plaga/Enfermedad": "perdida_plaga_enfermedad",
        "Inundación": "perdida_inundacion",
        "Helada": "perdida_helada",
        "Sequía": "perdida_sequia",
        "Otra": "perdida_otra",
    }
    causas = [
        {"causa": nombre, "casos": int(df[col].sum())}
        for nombre, col in causas_cols.items()
        if col in df.columns
    ]
    causas.sort(key=lambda x: x["casos"], reverse=True)

    # Presencia de cultivos ENA 2019 vs 2022
    cultivos_resumen = []
    for cid, grp in pres.groupby("cultivo_id"):
        row_19 = grp[grp["anio"] == 2019]["n_productores_estimados"].sum()
        row_22 = grp[grp["anio"] == 2022]["n_productores_estimados"].sum()
        cultivos_resumen.append({
            "cultivo_id": cid,
            "ena_2019": int(row_19),
            "ena_2022": int(row_22),
            "dptos": int(grp["departamento"].nunique()),
        })
    cultivos_resumen.sort(key=lambda x: x["ena_2022"], reverse=True)

    # Features del modelo
    features_nombres = {
        "P104_SUP_ha": "Superficie UA (ha)",
        "REGION": "Región natural",
        "DOMINIO": "Dominio geográfico",
        "P229A_1": "Usa abono orgánico",
        "P229A_2": "Usa fertilizante químico",
        "P229A_3": "Usa pesticida",
        "P229B": "Recibió asistencia técnica",
        "P229F": "Recibió capacitación",
        "P242_1": "Tiene riego",
        "P410A": "Tiene crédito",
        "num_cultivos": "N° de cultivos",
        "sup_cosechada_ha": "Superficie cosechada (ha)",
        "prod_kg_sum": "Producción total (kg)",
        "uso_semilla_cert": "Usa semilla certificada",
        "costo_total_soles": "Costo total (soles)",
        "jornales_total": "Jornales totales",
        "zona_alto_riesgo": "Zona de alto riesgo",
    }

    return {
        "resumen_general": {
            "total_uas_2022": int(len(df)),
            "con_perdida": int(df["tuvo_perdida"].sum()),
            "sin_perdida": int((df["tuvo_perdida"] == 0).sum()),
            "tasa_perdida_pct": round(float(df["tuvo_perdida"].mean()) * 100, 1),
            "departamentos": int(df["NOMBREDD"].nunique()),
            "columnas_dataset": int(len(df.columns)),
        },
        "pipeline": [
            {"paso": 1, "nombre": "Carga ENA 2022", "descripcion": "Módulo Cap100 (características UA) + Cap200 (cultivos cosechados) + Pérdidas", "registros": 30293},
            {"paso": 2, "nombre": "Carga ENA 2019", "descripcion": "Misma estructura — para validar tendencias y ampliar presencia de cultivos", "registros": 122705},
            {"paso": 3, "nombre": "Construcción variable objetivo", "descripcion": "tuvo_perdida = 1 si reportó pérdida total de al menos un cultivo (tabla Pérdidas)", "registros": 1603},
            {"paso": 4, "nombre": "Join por clave UA", "descripcion": "CONGLOMERADO + NSELUA + UA — une características del productor con sus pérdidas", "registros": 30293},
            {"paso": 5, "nombre": "Ingeniería de features", "descripcion": "Agregación de costos, jornales, sup cosechada y producción por UA", "registros": 30293},
            {"paso": 6, "nombre": "Dataset maestro limpio", "descripcion": "30,293 UAs · 40 columnas · listo para entrenamiento ML", "registros": 30293},
        ],
        "tasa_perdida_por_dpto": dptos,
        "causas_perdida": causas,
        "cultivos_presencia": cultivos_resumen,
        "features_modelo": [
            {"codigo": k, "nombre": v} for k, v in features_nombres.items()
        ],
    }


@router.get("/resumen", response_model=RespuestaResumen)
def obtener_resumen():
    """KPIs generales del modelo y la distribución de riesgo."""
    return obtener_predictor().resumen()


@router.get("/departamentos", response_model=list[RiesgoDepartamento])
def obtener_departamentos():
    """Riesgo agregado por departamento (para mapa y tabla)."""
    return obtener_predictor().por_departamento()


@router.get("/features", response_model=list[ImportanciaFeature])
def obtener_importancia_features():
    """Importancia de las variables del modelo."""
    return obtener_predictor().importancia_features()
