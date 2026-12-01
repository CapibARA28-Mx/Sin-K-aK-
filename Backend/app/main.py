"""Initial API and a read-only connection check for Supabase."""

from fastapi import FastAPI, HTTPException

from .supabase_client import get_public_client
from .lumi import router as lumi_router
from .predictive import router as predictive_router

app = FastAPI(title="Sin K'ak' API", version="0.1.0")
app.include_router(lumi_router)
app.include_router(predictive_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/supabase")
def supabase_health() -> dict[str, str]:
    try:
        get_public_client().table("food_catalog").select("id,outage_safe_hours_fridge").limit(1).execute()
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="No se pudo consultar food_catalog. Revisa la conexión y aplica el esquema.",
        ) from error
    return {"status": "ok"}


@app.get("/api/food-catalog")
def food_catalog() -> list[dict]:
    """Read the public reference catalog through the Supabase Data API."""
    try:
        response = (
            get_public_client()
            .table("food_catalog")
            .select("id,slug,name,category,refrigerator_days,freezer_days,outage_safe_hours_fridge,outage_safe_hours_freezer,default_priority,tip,image_url,source_name")
            .order("name")
            .execute()
        )
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="No se pudo consultar el catálogo de alimentos.",
        ) from error
    return response.data
