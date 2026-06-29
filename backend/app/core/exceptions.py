from fastapi import HTTPException, status
from typing import Any, Dict, Optional
from datetime import datetime


class ErrorCosechaia(Exception):
    """Excepción base personalizada de COSECHAIA."""

    def __init__(
        self,
        codigo: str,
        mensaje: str,
        detalles: Optional[Dict[str, Any]] = None,
        estado_http: int = status.HTTP_400_BAD_REQUEST,
    ):
        self.codigo = codigo
        self.mensaje = mensaje
        self.detalles = detalles or {}
        self.estado_http = estado_http
        self.timestamp = datetime.utcnow().isoformat() + "Z"
        super().__init__(self.mensaje)

    def a_diccionario(self) -> Dict[str, Any]:
        """Convierte la excepción a diccionario para respuesta JSON."""
        return {
            "error": {
                "codigo": self.codigo,
                "mensaje": self.mensaje,
                "detalles": self.detalles,
                "timestamp": self.timestamp,
            }
        }


class CredencialesInvalidas(ErrorCosechaia):
    """Usuario o contraseña inválidos."""

    def __init__(self, mensaje: str = "Credenciales inválidas"):
        super().__init__(
            codigo="CREDENCIALES_INVALIDAS",
            mensaje=mensaje,
            estado_http=status.HTTP_401_UNAUTHORIZED,
        )


class UsuarioNoAutorizado(ErrorCosechaia):
    """Usuario no tiene permisos para esta acción."""

    def __init__(self, mensaje: str = "No autorizado"):
        super().__init__(
            codigo="NO_AUTORIZADO",
            mensaje=mensaje,
            estado_http=status.HTTP_403_FORBIDDEN,
        )


class RecursoNoEncontrado(ErrorCosechaia):
    """Recurso solicitado no existe."""

    def __init__(self, recurso: str = "Recurso", id_recurso: Any = None):
        mensaje = f"{recurso} no encontrado"
        if id_recurso:
            mensaje += f" (ID: {id_recurso})"
        super().__init__(
            codigo="RECURSO_NO_ENCONTRADO",
            mensaje=mensaje,
            detalles={"recurso": recurso, "id": str(id_recurso)} if id_recurso else {},
            estado_http=status.HTTP_404_NOT_FOUND,
        )


class ErrorValidacion(ErrorCosechaia):
    """Error en validación de datos."""

    def __init__(self, mensaje: str, detalles: Optional[Dict] = None):
        super().__init__(
            codigo="ERROR_VALIDACION",
            mensaje=mensaje,
            detalles=detalles or {},
            estado_http=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )


class ErrorImportacionCSV(ErrorCosechaia):
    """Error durante la importación de archivo CSV."""

    def __init__(
        self,
        mensaje: str,
        fila: Optional[int] = None,
        detalles: Optional[Dict] = None,
    ):
        det = detalles or {}
        if fila:
            det["fila"] = fila
        super().__init__(
            codigo="ERROR_IMPORTACION_CSV",
            mensaje=mensaje,
            detalles=det,
            estado_http=status.HTTP_400_BAD_REQUEST,
        )


class ErrorBasesDatos(ErrorCosechaia):
    """Error al conectar o interactuar con la base de datos."""

    def __init__(self, mensaje: str = "Error en base de datos"):
        super().__init__(
            codigo="ERROR_BASE_DATOS",
            mensaje=mensaje,
            estado_http=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


class ErrorServicioExterno(ErrorCosechaia):
    """Error al conectar con servicio externo."""

    def __init__(self, servicio: str, mensaje: str = "Error de servicio externo"):
        super().__init__(
            codigo="ERROR_SERVICIO_EXTERNO",
            mensaje=f"{mensaje} ({servicio})",
            detalles={"servicio": servicio},
            estado_http=status.HTTP_502_BAD_GATEWAY,
        )


class ErrorArchivo(ErrorCosechaia):
    """Error al procesar archivo."""

    def __init__(
        self, mensaje: str, tipo_archivo: Optional[str] = None
    ):
        det = {}
        if tipo_archivo:
            det["tipo_archivo"] = tipo_archivo
        super().__init__(
            codigo="ERROR_ARCHIVO",
            mensaje=mensaje,
            detalles=det,
            estado_http=status.HTTP_400_BAD_REQUEST,
        )


def crear_excepcion_http(error: ErrorCosechaia) -> HTTPException:
    """
    Convierte ErrorCosechaia en HTTPException para FastAPI.
    """
    return HTTPException(
        status_code=error.estado_http,
        detail=error.a_diccionario(),
    )
