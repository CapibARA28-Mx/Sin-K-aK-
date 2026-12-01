"""Supervised logistic model trained solely on explicitly synthetic demo records."""

import csv
import math
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx
from fastapi import APIRouter, Header, HTTPException, Query
from pydantic import BaseModel

from .auth import verified_user_id

router = APIRouter(prefix="/api/predictive", tags=["Predicción de prueba"])
DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "predictive_demo_centro_tabasco.csv"


class Conditions(BaseModel):
    rain_mm: float
    wind_kmh: float
    temperature_c: float
    storm_forecast: bool
    planned_maintenance: bool
    rainy_season: bool = False


SCENARIOS: dict[str, tuple[str, Conditions]] = {
    "calma": ("Condiciones tranquilas", Conditions(rain_mm=0, wind_kmh=10, temperature_c=30, storm_forecast=False, planned_maintenance=False)),
    "lluvia": ("Lluvia intensa", Conditions(rain_mm=45, wind_kmh=35, temperature_c=30, storm_forecast=True, planned_maintenance=False)),
    "tormenta": ("Tormenta fuerte", Conditions(rain_mm=80, wind_kmh=60, temperature_c=29, storm_forecast=True, planned_maintenance=False)),
    "mantenimiento": ("Mantenimiento programado", Conditions(rain_mm=0, wind_kmh=10, temperature_c=30, storm_forecast=False, planned_maintenance=True)),
}
ScenarioId = Literal["calma", "lluvia", "tormenta", "mantenimiento"]


def features(conditions: Conditions) -> tuple[float, ...]:
    return (1.0, conditions.rain_mm / 80, conditions.wind_kmh / 80,
            max(conditions.temperature_c - 25, 0) / 15,
            float(conditions.storm_forecast), float(conditions.planned_maintenance),
            float(conditions.rainy_season))


def probability(weights: tuple[float, ...] | list[float], values: tuple[float, ...]) -> float:
    score = max(-30, min(30, sum(weight * value for weight, value in zip(weights, values))))
    return 1 / (1 + math.exp(-score))


@lru_cache(maxsize=1)
def trained_demo_model() -> tuple[tuple[float, ...], int]:
    with DATA_PATH.open(newline="", encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    if len(rows) < 100 or any(row["source"] != "synthetic_demo" or row["area"] != "Centro, Tabasco" for row in rows):
        raise RuntimeError("El conjunto de prueba debe contener solo registros sintéticos de Centro, Tabasco.")

    samples = []
    for row in rows:
        conditions = Conditions(
            rain_mm=float(row["rain_mm"]), wind_kmh=float(row["wind_kmh"]),
            temperature_c=float(row["temperature_c"]),
            storm_forecast=row["storm_forecast"] == "1",
            planned_maintenance=row["planned_maintenance"] == "1",
            rainy_season=5 <= datetime.fromisoformat(row["date"]).month <= 10,
        )
        samples.append((features(conditions), int(row["outage_next_24h"])))

    weights = [0.0] * 7
    for _ in range(1200):
        gradients = [0.0] * len(weights)
        for values, label in samples:
            error = probability(weights, values) - label
            for index, value in enumerate(values):
                gradients[index] += error * value
        for index in range(len(weights)):
            weights[index] -= 0.8 * (gradients[index] / len(rows) + (0.002 * weights[index] if index else 0))
    return tuple(weights), len(rows)


class DemoPrediction(BaseModel):
    area: str
    scenario: str
    source: Literal["synthetic_demo"]
    risk_percent: int
    level: Literal["bajo", "medio", "alto"]
    conditions: Conditions
    training_records: int
    notice: str


class CurrentPrediction(BaseModel):
    area: str
    source: Literal["synthetic_demo"]
    weather_source: Literal["open_meteo"]
    risk_percent: int
    level: Literal["bajo", "medio", "alto"]
    conditions: Conditions
    season: str
    forecast_hours: int
    calculated_at: str
    notice: str


def forecast_conditions(latitude: float, longitude: float, month: int) -> Conditions:
    try:
        with httpx.Client(timeout=10) as client:
            response = client.get("https://api.open-meteo.com/v1/forecast", params={
                "latitude": latitude, "longitude": longitude,
                "hourly": "temperature_2m,precipitation,wind_speed_10m,weather_code",
                "forecast_hours": 24, "timezone": "America/Mexico_City",
            })
            response.raise_for_status()
            hourly = response.json()["hourly"]
        rain = hourly["precipitation"]
        wind = hourly["wind_speed_10m"]
        temperature = hourly["temperature_2m"]
        codes = hourly["weather_code"]
        if any(len(values) != 24 or any(value is None or not math.isfinite(float(value)) for value in values)
               for values in (rain, wind, temperature, codes)):
            raise ValueError("Pronóstico horario incompleto")
        return Conditions(
            rain_mm=round(sum(rain), 1), wind_kmh=round(max(wind), 1),
            temperature_c=round(sum(temperature) / 24, 1),
            storm_forecast=any(code >= 95 for code in codes),
            planned_maintenance=False, rainy_season=5 <= month <= 10,
        )
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="No se pudo obtener el pronóstico del clima. Intenta de nuevo más tarde.") from exc


@router.get("/current", response_model=CurrentPrediction)
def current_risk(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    authorization: str | None = Header(default=None),
) -> CurrentPrediction:
    verified_user_id(authorization)
    now = datetime.now(timezone(timedelta(hours=-6)))
    conditions = forecast_conditions(latitude, longitude, now.month)
    weights, _ = trained_demo_model()
    risk = round(probability(weights, features(conditions)) * 100)
    return CurrentPrediction(
        area="Clima de tu ubicación · modelo inicial de Centro, Tabasco",
        source="synthetic_demo", weather_source="open_meteo", risk_percent=risk,
        level="alto" if risk >= 25 else "medio" if risk >= 8 else "bajo",
        conditions=conditions, season="lluvias" if conditions.rainy_season else "secas",
        forecast_hours=24, calculated_at=now.isoformat(),
        notice="Estimación preliminar basada en el clima, aún no validada con registros reales de cortes. No es una alerta de CFE.",
    )


@router.get("/demo", response_model=DemoPrediction)
def simulate_risk(scenario: ScenarioId, authorization: str | None = Header(default=None)) -> DemoPrediction:
    verified_user_id(authorization)
    label, conditions = SCENARIOS[scenario]
    weights, count = trained_demo_model()
    risk = round(probability(weights, features(conditions)) * 100)
    level = "alto" if risk >= 25 else "medio" if risk >= 8 else "bajo"
    return DemoPrediction(
        area="Centro, Tabasco", scenario=label, source="synthetic_demo", risk_percent=risk,
        level=level, conditions=conditions, training_records=count,
        notice="Simulación con datos inventados. No es un pronóstico real ni una alerta de CFE.",
    )
