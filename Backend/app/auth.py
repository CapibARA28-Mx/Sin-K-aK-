"""Verify Supabase Auth sessions before serving account-scoped API features."""

from fastapi import HTTPException

from .supabase_client import get_public_client


def verified_user_id(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Inicia sesión para continuar.")
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Inicia sesión para continuar.")
    try:
        user = get_public_client().auth.get_user(token).user
    except Exception as error:
        raise HTTPException(status_code=401, detail="La sesión no es válida. Inicia sesión de nuevo.") from error
    if not user:
        raise HTTPException(status_code=401, detail="La sesión no es válida. Inicia sesión de nuevo.")
    return user.id
