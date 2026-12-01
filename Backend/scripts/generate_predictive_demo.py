"""Regenerate the explicitly synthetic Centro, Tabasco training records."""

import csv
import random
from datetime import date, timedelta
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "data" / "predictive_demo_centro_tabasco.csv"
SEED = 20261130


def generate_rows():
    rng = random.Random(SEED)
    day = date(2022, 1, 1)
    while day <= date(2026, 10, 31):
        rainy = 5 <= day.month <= 10
        rain = min(100, rng.expovariate(1 / (15 if rainy else 7))) if rng.random() < (0.58 if rainy else 0.28) else 0
        wind = min(80, max(2, rng.gauss(15, 6) + rain * 0.22))
        temperature = min(42, max(21, rng.gauss(33 if rainy else 30, 3)))
        storm = int(rain >= 25 or wind >= 45)
        maintenance = int(rng.random() < 0.025)
        probability = min(0.9, 0.015 + rainy * 0.012 + rain * 0.0012 + max(wind - 25, 0) * 0.002
                          + max(temperature - 35, 0) * 0.003 + storm * 0.12 + maintenance * 0.65)
        yield {
            "date": day.isoformat(),
            "area": "Centro, Tabasco",
            "source": "synthetic_demo",
            "rain_mm": round(rain, 1),
            "wind_kmh": round(wind, 1),
            "temperature_c": round(temperature, 1),
            "storm_forecast": storm,
            "planned_maintenance": maintenance,
            "outage_next_24h": int(rng.random() < probability),
        }
        day += timedelta(days=1)


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    rows = list(generate_rows())
    with OUTPUT.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f"Generated {len(rows)} synthetic demo records: {OUTPUT}")


if __name__ == "__main__":
    main()
