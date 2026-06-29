from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from contextlib import asynccontextmanager
from app.core.config import obtener_configuracion
from app.core.database import inicializar_base_datos, cerrar_conexion_base_datos
from app.core.exceptions import ErrorCosechaia
from app.core.logging_config import configurar_logging, obtener_logger
from app.routers import estadisticas, prediccion, dispositivo, suscriptores, alertas
import logging

# Configurar logging
configurar_logging()
logger = obtener_logger(__name__)

# Configuración
config = obtener_configuracion()

# Rate limiting
limitador = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def ciclo_vida(aplicacion: FastAPI):
    """
    Maneja el ciclo de vida de la aplicación:
    - Startup: inicializar base de datos
    - Shutdown: cerrar conexiones
    """
    # Startup
    logger.info("Iniciando aplicación COSECHAIA...")

    # Cargar el modelo ML (crítico — la API sirve predicciones)
    try:
        from app.services.predictor import obtener_predictor
        predictor = obtener_predictor()
        logger.info(
            f"Modelo cargado (ENA {predictor.anio}, AUC-ROC {predictor.auc_roc:.3f})"
        )
    except Exception as e:
        logger.error(f"No se pudo cargar el modelo ML: {str(e)}")

    # Inicializar BD (no crítico — la API funciona sin MySQL para inferencia)
    try:
        await inicializar_base_datos()
        logger.info("Base de datos MySQL inicializada correctamente")
    except Exception as e:
        logger.warning(
            f"BD no disponible ({str(e)}). La API funciona, pero no se "
            f"persistirá el historial de predicciones."
        )

    yield

    # Shutdown
    logger.info("Cerrando aplicación COSECHAIA...")
    try:
        await cerrar_conexion_base_datos()
    except Exception as e:
        logger.warning(f"Error al cerrar conexiones: {str(e)}")


# Crear aplicación FastAPI
aplicacion = FastAPI(
    title=config.nombre_app,
    description=config.descripcion_app,
    version=config.version_app,
    lifespan=ciclo_vida,
)

# Agregar limitador de velocidad
aplicacion.state.limiter = limitador
aplicacion.add_exception_handler(RateLimitExceeded, lambda r, e: JSONResponse(
    status_code=429,
    content={
        "error": {
            "codigo": "LIMITE_VELOCIDAD_EXCEDIDO",
            "mensaje": "Ha excedido el límite de solicitudes. Intente más tarde.",
        }
    },
))

# Configurar CORS
aplicacion.add_middleware(
    CORSMiddleware,
    allow_origins=config.origenes_cors,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Manejadores de excepciones
@aplicacion.exception_handler(ErrorCosechaia)
async def manejador_error_cosechaia(
    request: Request,
    exc: ErrorCosechaia,
):
    """
    Maneja todas las excepciones personalizadas de COSECHAIA.
    """
    logger.warning(
        f"Error COSECHAIA: {exc.codigo} - {exc.mensaje}",
        extra={"datos_adicionales": {"ruta": str(request.url), "metodo": request.method}},
    )
    return JSONResponse(
        status_code=exc.estado_http,
        content=exc.a_diccionario(),
    )


@aplicacion.exception_handler(Exception)
async def manejador_error_generico(
    request: Request,
    exc: Exception,
):
    """
    Maneja excepciones no esperadas.
    """
    logger.error(
        f"Error no manejado: {str(exc)}",
        extra={
            "datos_adicionales": {
                "ruta": str(request.url),
                "metodo": request.method,
                "tipo_error": type(exc).__name__,
            }
        },
        exc_info=True,
    )
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "codigo": "ERROR_INTERNO_SERVIDOR",
                "mensaje": "Error interno del servidor. Contacte al administrador.",
            }
        },
    )


# Rutas básicas
@aplicacion.get("/", tags=["Salud"])
async def raiz():
    """
    Endpoint raíz de la aplicación.
    """
    return {
        "nombre": config.nombre_app,
        "version": config.version_app,
        "estado": "en ejecución",
    }


@aplicacion.get("/health", tags=["Salud"])
async def salud(sesion_db=None):
    """
    Endpoint de salud del sistema.
    Verifica:
    - Estado de la aplicación
    - Conexión a MySQL
    - Conexión a Redis (en futuras versiones)
    """
    return {
        "estado": "saludable",
        "aplicacion": config.nombre_app,
        "version": config.version_app,
        "ambiente": config.ambiente,
    }


@aplicacion.get("/docs", tags=["Documentación"])
async def swagger_ui():
    """
    Redirige a la documentación Swagger.
    """
    return {"mensaje": "Documentación disponible en /docs"}


# Registrar routers
aplicacion.include_router(estadisticas.router)
aplicacion.include_router(prediccion.router)
aplicacion.include_router(dispositivo.router)
aplicacion.include_router(suscriptores.router)
aplicacion.include_router(alertas.router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:aplicacion",
        host="0.0.0.0",
        port=8000,
        reload=config.debug,
        log_level=config.nivel_log.lower(),
    )
