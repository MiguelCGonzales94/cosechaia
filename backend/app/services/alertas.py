"""
Motor de alertas tempranas de CosechaIA.

Lógica: para cada suscriptor activo cruza tres fuentes:
  1. ENA 2022 — meses reales de siembra y cosecha de su cultivo en su departamento
  2. Clima actual — alertas de helada, sequía y lluvia intensa (Open-Meteo 7 días)
  3. Perfil del suscriptor — qué cultivos registró

Solo se envía mensaje cuando hay algo concreto que el agricultor deba hacer ahora.
"""
from datetime import date
from functools import lru_cache
from pathlib import Path

import pandas as pd
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import obtener_configuracion
from app.core.logging_config import obtener_logger
from app.models.suscriptor import Suscriptor
from app.models.alerta import Alerta
from app.services import whatsapp

config = obtener_configuracion()
logger = obtener_logger(__name__)

RAIZ = Path(__file__).resolve().parents[3]
RUTA_CLIMA      = RAIZ / "data" / "senamhi" / "clima_alertas.csv"
RUTA_SC         = RAIZ / "data" / "entrada" / "siembra_cosecha_ena.csv"


# ── Carga de datos ────────────────────────────────────────────────────────────

def cargar_clima() -> dict[int, dict]:
    """Devuelve {ccdd: fila_clima} con alertas activas esta semana."""
    if not RUTA_CLIMA.exists():
        return {}
    df = pd.read_csv(RUTA_CLIMA)
    return {int(r["ccdd"]): r.to_dict() for _, r in df.iterrows()}


def cargar_calendario_ena() -> pd.DataFrame:
    """Retorna el dataframe de meses de siembra y cosecha por cultivo y departamento."""
    if not RUTA_SC.exists():
        return pd.DataFrame()
    return pd.read_csv(RUTA_SC)


# ── Lógica de temporada ───────────────────────────────────────────────────────

def _normalizar(s: str) -> str:
    """Quita tildes y convierte a mayúsculas para comparación robusta."""
    import unicodedata
    return ''.join(
        c for c in unicodedata.normalize('NFD', s.upper().strip())
        if unicodedata.category(c) != 'Mn'
    )


def _meses_ena(df: pd.DataFrame, dpto: str, cultivo: str, tipo: str) -> list[int]:
    """Meses (1-12) en que productores de ese dpto siembran/cosechan ese cultivo."""
    dpto_norm    = _normalizar(dpto)
    cultivo_norm = _normalizar(cultivo)

    mask = (
        df["departamento"].apply(_normalizar) == dpto_norm
    ) & (
        df["cultivo"].apply(_normalizar) == cultivo_norm
    ) & (
        df["tipo"] == tipo
    ) & (
        df["productores"] >= 3
    )
    return sorted(df[mask]["mes"].astype(int).tolist())


def _estado_temporada(mes_actual: int, meses_siembra: list[int], meses_cosecha: list[int]) -> str:
    """Devuelve 'siembra', 'cosecha', 'previo_siembra', 'previo_cosecha' o 'fuera'."""
    if mes_actual in meses_siembra:
        return "siembra"
    if mes_actual in meses_cosecha:
        return "cosecha"
    # Mes previo a siembra o cosecha (anticipar)
    sig = (mes_actual % 12) + 1
    if sig in meses_siembra:
        return "previo_siembra"
    if sig in meses_cosecha:
        return "previo_cosecha"
    return "fuera"


# ── Construcción del mensaje ──────────────────────────────────────────────────

NOMBRE_MES = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
              "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]


def construir_mensaje(
    s: Suscriptor,
    cultivo: str,
    estado: str,
    meses_siembra: list[int],
    meses_cosecha: list[int],
    eventos: list[str],
    clima: dict,
) -> str:
    """Genera un mensaje útil, concreto y sin tecnicismos."""

    meses_s_txt = " · ".join(NOMBRE_MES[m] for m in meses_siembra) or "—"
    meses_c_txt = " · ".join(NOMBRE_MES[m] for m in meses_cosecha) or "—"
    mes_actual_txt = NOMBRE_MES[date.today().month]

    lineas = [f"🌾 *CosechaIA — {s.departamento}*", ""]

    # ── Mensaje principal según temporada ─────────────────────────────────────
    if estado == "siembra":
        if eventos:
            lineas += [
                f"Hola {s.nombre}, *es el momento de sembrar tu {cultivo}* en {s.departamento}.",
                f"Sin embargo, hay condiciones climáticas que debes considerar antes de hacerlo:",
            ]
        else:
            lineas += [
                f"Hola {s.nombre}, ✅ *es buen momento para sembrar tu {cultivo}*.",
                f"El clima en {s.departamento} está favorable esta semana.",
            ]

    elif estado == "cosecha":
        if eventos:
            lineas += [
                f"Hola {s.nombre}, *es época de cosechar tu {cultivo}* en {s.departamento}.",
                f"⚠️ Hay condiciones climáticas que podrían afectar tu cosecha:",
            ]
        else:
            lineas += [
                f"Hola {s.nombre}, ✅ *es buen momento para cosechar tu {cultivo}*.",
                f"El clima en {s.departamento} no presenta alertas esta semana.",
            ]

    elif estado == "previo_siembra":
        lineas += [
            f"Hola {s.nombre}, el próximo mes comienza la temporada de siembra de *{cultivo}* en {s.departamento}.",
            f"📅 Meses de siembra en tu zona: {meses_s_txt}",
        ]
        if eventos:
            lineas.append("Revisa estas condiciones climáticas antes de preparar tu parcela:")

    elif estado == "previo_cosecha":
        lineas += [
            f"Hola {s.nombre}, el próximo mes comienza la cosecha de *{cultivo}* en {s.departamento}.",
            f"📅 Meses de cosecha en tu zona: {meses_c_txt}",
        ]
        if eventos:
            lineas.append("Ten en cuenta estas condiciones climáticas:")

    else:
        # Fuera de temporada — solo alertar si hay evento climático grave
        lineas += [
            f"Hola {s.nombre}, aviso climático para {s.departamento}.",
            f"Tu cultivo *{cultivo}* se siembra en: {meses_s_txt}",
        ]

    # ── Condiciones climáticas — siempre se muestra ──────────────────────────
    lineas.append("")
    lineas.append("🌦️ *Esta semana en tu zona:*")
    if eventos:
        if "helada" in eventos:
            tmin = clima.get("temp_min_semana", "?")
            lineas.append(f"• ❄️ Helada — temperatura mínima hasta {tmin}°C")
        if "lluvia intensa" in eventos:
            prec = clima.get("precip_max_dia", "?")
            lineas.append(f"• 🌧️ Lluvia intensa — hasta {prec} mm en un día")
        if "sequía" in eventos:
            lineas.append("• 🏜️ Semana seca — poca lluvia en tu zona")
    else:
        tmin = clima.get("temp_min_semana")
        prec = clima.get("precip_total_semana")
        lineas.append("• ✅ Sin alertas climáticas activas")
        if tmin is not None:
            lineas.append(f"• 🌡️ Temperatura mínima: {tmin}°C")
        if prec is not None:
            lineas.append(f"• 💧 Lluvia semanal: {prec} mm")

    # ── Recomendaciones concretas ─────────────────────────────────────────────
    recs = []
    if estado in ("siembra", "previo_siembra"):
        if "helada" in eventos:
            recs.append(f"Espera a que pasen las heladas antes de sembrar tu {cultivo}.")
            recs.append("Si ya sembraste, cubre las plantas con manta o paja esta noche.")
        if "sequía" in eventos:
            recs.append("Asegura agua disponible antes de sembrar — la tierra necesita humedad.")
        if "lluvia intensa" in eventos:
            recs.append("Espera a que pase la lluvia fuerte para no malograr la semilla.")
        if not recs and estado == "siembra":
            recs.append(f"Las condiciones son buenas — aprovecha esta semana para sembrar tu {cultivo}.")

    elif estado in ("cosecha", "previo_cosecha"):
        if "lluvia intensa" in eventos:
            recs.append(f"Cosecha lo antes posible tu {cultivo} — la lluvia fuerte puede malograr la producción.")
        if "helada" in eventos:
            recs.append(f"Recoge los frutos más maduros de tu {cultivo} antes de la noche.")
        if "sequía" in eventos:
            recs.append("Mantén riego si tienes — el déficit de lluvia puede retrasar la maduración.")
        if not recs and estado == "cosecha":
            recs.append(f"Buen clima para cosechar — organiza la recogida de tu {cultivo} esta semana.")

    else:
        if "helada" in eventos:
            recs.append(f"Protege tu {cultivo} del frío aunque no sea temporada principal.")
        if not recs:
            recs.append(f"Mantente atento al clima cuando se acerque la temporada de siembra ({meses_s_txt}).")

    if recs:
        lineas.append("")
        lineas.append("📋 *Qué hacer:*")
        lineas += [f"• {r}" for r in recs]

    lineas.append("")
    lineas.append(f"📅 Siembra en {s.departamento}: {meses_s_txt}  |  Cosecha: {meses_c_txt}")
    lineas.append("_Aviso automático · CosechaIA · Datos ENA 2019 y 2022 (INEI)_")
    return "\n".join(lineas)


# ── Motor principal ───────────────────────────────────────────────────────────

async def _procesar_suscriptor(
    s: Suscriptor,
    calendario: pd.DataFrame,
    clima_por_dpto: dict,
    session_id: str,
    solo_simular: bool,
    db: AsyncSession,
    forzar: bool = False,
) -> tuple[list, int, int, int]:
    """Procesa un suscriptor y devuelve (detalle, generadas, enviadas, fallidas)."""
    mes_actual = date.today().month
    clima = clima_por_dpto.get(s.departamento_ccdd, {})
    eventos = [nombre for col, nombre in {
        "alerta_helada": "helada",
        "alerta_lluvia_intensa": "lluvia intensa",
        "alerta_sequia": "sequía",
    }.items() if clima.get(col, 0) == 1]

    cultivos_lista = [c.strip() for c in (s.cultivos or "").split(",") if c.strip()]
    if not cultivos_lista:
        cultivos_lista = ["tu cultivo"]

    generadas = enviadas = fallidas = 0
    detalle = []

    for cultivo in cultivos_lista:
        meses_s = _meses_ena(calendario, s.departamento, cultivo, "siembra")
        meses_c = _meses_ena(calendario, s.departamento, cultivo, "cosecha")
        estado  = _estado_temporada(mes_actual, meses_s, meses_c)

        if estado == "fuera" and not eventos and not forzar:
            continue

        generadas += 1
        mensaje = construir_mensaje(s, cultivo, estado, meses_s, meses_c, eventos, clima)
        enviado, error = False, ""

        if not solo_simular:
            try:
                r = await whatsapp.enviar_mensaje(session_id, s.telefono, mensaje)
                enviado = r.get("_status") == 200 and r.get("ok", False)
                if not enviado:
                    error = r.get("error", "Error desconocido")
            except whatsapp.WorkerNoDisponible as e:
                error = f"worker no disponible: {e}"
            except Exception as e:
                error = str(e)

        if enviado:
            enviadas += 1
        elif not solo_simular:
            fallidas += 1

        db.add(Alerta(
            suscriptor_id=s.id,
            suscriptor_nombre=s.nombre,
            telefono=s.telefono,
            nivel_riesgo=estado,
            probabilidad=0.0,
            eventos_clima=",".join(eventos),
            mensaje=mensaje,
            enviado=enviado,
            error=error[:255],
        ))
        detalle.append({
            "suscriptor": s.nombre,
            "accion": "alerta",
            "nivel": estado,
            "cultivo": cultivo,
            "eventos": eventos,
            "enviado": enviado,
            "error": error,
        })

    return detalle, generadas, enviadas, fallidas


async def evaluar_uno(db: AsyncSession, s: Suscriptor, solo_simular: bool = False) -> dict:
    """Evalúa y envía alerta a un único suscriptor — siempre fuerza el envío."""
    clima_por_dpto = cargar_clima()
    calendario     = cargar_calendario_ena()
    session_id     = config.session_alertas

    detalle, generadas, enviadas, fallidas = await _procesar_suscriptor(
        s, calendario, clima_por_dpto, session_id, solo_simular, db, forzar=True
    )
    await db.commit()
    return {
        "total_suscriptores": 1,
        "alertas_generadas": generadas,
        "enviadas": enviadas,
        "fallidas": fallidas,
        "detalle": detalle,
    }


async def evaluar_y_enviar(db: AsyncSession, solo_simular: bool = False) -> dict:
    """Evalúa a todos los suscriptores activos y envía alertas."""
    clima_por_dpto = cargar_clima()
    calendario     = cargar_calendario_ena()
    session_id     = config.session_alertas

    res = await db.execute(select(Suscriptor).where(Suscriptor.activo == True))  # noqa: E712
    suscriptores = res.scalars().all()

    generadas = enviadas = fallidas = 0
    detalle = []

    for s in suscriptores:
        d, g, e, f = await _procesar_suscriptor(
            s, calendario, clima_por_dpto, session_id, solo_simular, db
        )
        detalle.extend(d)
        generadas += g
        enviadas  += e
        fallidas  += f

    await db.commit()
    return {
        "total_suscriptores": len(suscriptores),
        "alertas_generadas": generadas,
        "enviadas": enviadas,
        "fallidas": fallidas,
        "detalle": detalle,
    }
