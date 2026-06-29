from pydantic_settings import BaseSettings
from typing import Optional
from functools import lru_cache


class Configuracion(BaseSettings):
    """
    Configuración central del proyecto COSECHAIA.
    Las variables se cargan desde .env o del ambiente.
    """

    # Información de la aplicación
    nombre_app: str = "COSECHAIA"
    version_app: str = "1.0.0"
    descripcion_app: str = "Plataforma de alerta temprana agrícola con datos CSV SENAMHI"

    # Base de datos (MySQL/MariaDB vía Laragon — root sin contraseña por defecto)
    url_base_datos: str = "mysql+aiomysql://root:@localhost:3306/cosechaia"
    echo_sql: bool = False

    # Redis
    url_redis: str = "redis://localhost:6379/0"

    # JWT
    clave_secreta_jwt: str = "cambiar-en-produccion-clave-muy-segura"
    algoritmo_jwt: str = "HS256"
    minutos_expiracion_token_acceso: int = 60
    dias_expiracion_token_recarga: int = 7

    # WhatsApp Worker
    url_whatsapp_worker: str = "http://localhost:3001"
    clave_api_whatsapp_worker: str = "clave-interna-compartida"
    # ID de la sesión/dispositivo que envía las alertas (el "número principal")
    session_alertas: str = "alertas-cosechaia"

    # SENAMHI CSV
    ruta_csv_senamhi: str = "/data/senamhi/Variables_Meteorologicas_SENAMHI.csv"
    distancia_maxima_estacion_km: float = 50.0

    # Carga de datos
    directorio_uploads: str = "/data/uploads"
    tamaño_maximo_upload_mb: int = 10
    extensiones_permitidas: list = [".csv", ".xlsx", ".json"]

    # CORS
    origenes_cors: list = ["http://localhost:3000", "http://localhost:5173"]

    # Logging
    nivel_log: str = "INFO"

    # Desarrollo
    ambiente: str = "desarrollo"  # desarrollo, test, produccion
    debug: bool = True

    # Límites de rate limiting
    limite_general_por_minuto: int = 100
    limite_login_por_minuto: int = 20

    # Umbrales de alertas (valores por defecto)
    umbral_temp_min_helada: float = 2.0
    umbral_temp_urgente_helada: float = 0.0
    umbral_precipitacion_intensa_mm: float = 25.0
    umbral_precipitacion_urgente_mm: float = 50.0
    dias_minimos_sequia: int = 10
    umbral_temp_max_estres_termico: float = 35.0

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def obtener_configuracion() -> Configuracion:
    """
    Obtiene la instancia única de configuración (patrón singleton).
    """
    return Configuracion()
