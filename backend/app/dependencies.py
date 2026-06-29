from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from jose import JWTError, jwt
from typing import Optional, Annotated
from app.core.database import obtener_sesion_base_datos
from app.core.config import obtener_configuracion
from app.core.exceptions import (
    CredencialesInvalidas,
    UsuarioNoAutorizado,
)


esquema_seguridad = HTTPBearer()
config = obtener_configuracion()


async def obtener_token_actual(
    credenciales: HTTPAuthCredentials = Depends(esquema_seguridad),
) -> str:
    """
    Extrae y valida el token JWT del header Authorization.
    """
    token = credenciales.credentials
    try:
        # Verificar que el token pueda decodificarse
        jwt.decode(
            token,
            config.clave_secreta_jwt,
            algorithms=[config.algoritmo_jwt],
        )
    except JWTError:
        raise CredencialesInvalidas("Token inválido o expirado")
    return token


async def obtener_usuario_actual(
    token: str = Depends(obtener_token_actual),
    sesion: AsyncSession = Depends(obtener_sesion_base_datos),
) -> dict:
    """
    Obtiene el usuario actual a partir del token JWT.
    Nota: Implementación básica que será completada en Paso 3.
    """
    try:
        # Decodificar token
        datos_token = jwt.decode(
            token,
            config.clave_secreta_jwt,
            algorithms=[config.algoritmo_jwt],
        )
        usuario_id = datos_token.get("sub")
        if not usuario_id:
            raise CredencialesInvalidas("Token sin información de usuario")
        return {"id": usuario_id, "tipo": datos_token.get("tipo", "usuario")}
    except JWTError:
        raise CredencialesInvalidas("Token inválido")


async def verificar_es_admin(
    usuario_actual: dict = Depends(obtener_usuario_actual),
) -> dict:
    """
    Verifica que el usuario actual sea administrador.
    """
    if usuario_actual.get("tipo") != "admin":
        raise UsuarioNoAutorizado("Se requieren permisos de administrador")
    return usuario_actual


# Anotaciones de tipo para uso simplificado
UsuarioActual = Annotated[dict, Depends(obtener_usuario_actual)]
UsuarioAdmin = Annotated[dict, Depends(verificar_es_admin)]
SesionDB = Annotated[AsyncSession, Depends(obtener_sesion_base_datos)]
