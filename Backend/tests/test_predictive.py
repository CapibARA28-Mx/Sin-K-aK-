import csv
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app
from app import predictive


class PredictiveDemoTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_demo_requires_a_supabase_session(self):
        response = self.client.get("/api/predictive/demo?scenario=calma")
        self.assertEqual(response.status_code, 401)

    def test_all_training_rows_are_explicitly_synthetic(self):
        with predictive.DATA_PATH.open(newline="", encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
        self.assertGreater(len(rows), 100)
        self.assertTrue(all(row["source"] == "synthetic_demo" and row["area"] == "Centro, Tabasco" for row in rows))

    def test_scenarios_change_the_demo_result(self):
        with patch.object(predictive, "verified_user_id", return_value="user-1"):
            calm = self.client.get("/api/predictive/demo?scenario=calma")
            storm = self.client.get("/api/predictive/demo?scenario=tormenta")
            maintenance = self.client.get("/api/predictive/demo?scenario=mantenimiento")
        self.assertEqual(calm.status_code, 200)
        self.assertEqual(storm.status_code, 200)
        self.assertEqual(maintenance.status_code, 200)
        self.assertEqual(calm.json()["source"], "synthetic_demo")
        self.assertLess(calm.json()["risk_percent"], storm.json()["risk_percent"])
        self.assertLess(storm.json()["risk_percent"], maintenance.json()["risk_percent"])
        self.assertIn("No es un pronóstico real", calm.json()["notice"])

    def test_current_uses_forecast_and_requires_auth(self):
        unauthorized = self.client.get("/api/predictive/current?latitude=17.99&longitude=-92.93")
        self.assertEqual(unauthorized.status_code, 401)
        conditions = predictive.Conditions(rain_mm=32, wind_kmh=40, temperature_c=29,
                                           storm_forecast=True, planned_maintenance=False, rainy_season=True)
        with patch.object(predictive, "verified_user_id", return_value="user-1"), \
             patch.object(predictive, "forecast_conditions", return_value=conditions) as forecast:
            response = self.client.get("/api/predictive/current?latitude=17.99&longitude=-92.93")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["weather_source"], "open_meteo")
        self.assertEqual(response.json()["conditions"]["rain_mm"], 32)
        self.assertIn("no validada con registros reales", response.json()["notice"])
        forecast.assert_called_once()

    def test_forecast_aggregates_24_hours_and_season(self):
        hourly = {"precipitation": [2] * 24, "wind_speed_10m": [12] * 23 + [46],
                  "temperature_2m": [30] * 24, "weather_code": [3] * 23 + [95]}
        class WeatherResponse:
            def raise_for_status(self): pass
            def json(self): return {"hourly": hourly}
        with patch.object(predictive.httpx, "Client") as client:
            client.return_value.__enter__.return_value.get.return_value = WeatherResponse()
            conditions = predictive.forecast_conditions(17.99, -92.93, 7)
            params = client.return_value.__enter__.return_value.get.call_args.kwargs["params"]
        self.assertEqual(params["forecast_hours"], 24)
        self.assertEqual(conditions.rain_mm, 48)
        self.assertEqual(conditions.wind_kmh, 46)
        self.assertTrue(conditions.storm_forecast)
        self.assertTrue(conditions.rainy_season)

    def test_incomplete_forecast_returns_no_prediction(self):
        class WeatherResponse:
            def raise_for_status(self): pass
            def json(self): return {"hourly": {"precipitation": [0] * 23,
                "wind_speed_10m": [10] * 24, "temperature_2m": [30] * 24,
                "weather_code": [3] * 24}}
        with patch.object(predictive.httpx, "Client") as client:
            client.return_value.__enter__.return_value.get.return_value = WeatherResponse()
            with self.assertRaises(predictive.HTTPException) as error:
                predictive.forecast_conditions(17.99, -92.93, 1)
        self.assertEqual(error.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
