import logging
import json
from datetime import datetime
from typing import Any, Dict
from app.core.config import obtener_configuracion


class FormateadorJSON(logging.Formatter):
    """
    Formateador personalizado que emite logs en formato JSON estructurado.
    """

    def format(self, registro: logging.LogRecord) -> str:
        log_dict: Dict[str, Any] = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "nivel": registro.levelname,
            "logger": registro.name,
            "mensaje": registro.getMessage(),
            "modulo": registro.module,
            "funcion": registro.funcName,
            "linea": registro.lineno,
        }

        # Agregar información de excepción si existe
        if registro.exc_info:
            log_dict["excepcion"] = self.formatException(registro.exc_info)

        # Agregar datos adicionales si están presentes
        if hasattr(registro, "datos_adicionales"):
            log_dict["datos"] = registro.datos_adicionales

        return json.dumps(log_dict, ensure_ascii=False)


def configurar_logging():
    """
    Configura el sistema de logging del proyecto.
    Logs en JSON en consola y archivo.
    """
    config = obtener_configuracion()

    # Obtener nivel de logging desde configuración
    nivel_logging = getattr(logging, config.nivel_log.upper(), logging.INFO)

    # Crear logger raíz
    logger_raiz = logging.getLogger()
    logger_raiz.setLevel(nivel_logging)

    # Limpiar handlers existentes
    for handler in logger_raiz.handlers[:]:
        logger_raiz.removeHandler(handler)

    # Handler para consola
    handler_consola = logging.StreamHandler()
    handler_consola.setLevel(nivel_logging)
    formateador_json = FormateadorJSON()
    handler_consola.setFormatter(formateador_json)
    logger_raiz.addHandler(handler_consola)

    # Handler para archivo
    try:
        handler_archivo = logging.FileHandler(
            "logs/cosechaia.log",
            encoding="utf-8",
        )
        handler_archivo.setLevel(nivel_logging)
        handler_archivo.setFormatter(formateador_json)
        logger_raiz.addHandler(handler_archivo)
    except (OSError, IOError):
        # Si no se puede crear el archivo de logs, continuar sin él
        pass

    # Reducir verbosidad de librerías externas
    logging.getLogger("sqlalchemy").setLevel(logging.WARNING)
    logging.getLogger("urllib3").setLevel(logging.WARNING)
    logging.getLogger("asyncio").setLevel(logging.WARNING)

    return logger_raiz


def obtener_logger(nombre: str) -> logging.Logger:
    """
    Obtiene un logger con el nombre especificado.
    """
    return logging.getLogger(nombre)
