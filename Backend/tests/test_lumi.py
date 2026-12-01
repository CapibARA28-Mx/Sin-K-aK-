import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app import lumi
from app.main import app


class FakeProvider:
    def answer(self, question, history):
        return f"Respuesta para: {question} ({len(history)} turnos)"


class FakeOpenAIClient:
    def __init__(self):
        self.last_call = None
        self.responses = self

    def create(self, **kwargs):
        self.last_call = kwargs
        return type("Response", (), {"output_text": "Consejo breve"})()


class LumiApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_requires_a_supabase_session(self):
        response = self.client.post("/api/lumi/chat", json={"question": "¿Qué hago?"})
        self.assertEqual(response.status_code, 401)

    def test_emergency_uses_reviewed_guidance_without_a_model(self):
        with patch.object(lumi, "verified_user_id", return_value="user-1"):
            response = self.client.post("/api/lumi/chat", json={"question": "Veo chispas y un cable caído"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["source"], "guide")
        self.assertIn("911", response.json()["answer"])

    def test_model_reply_uses_the_configured_provider(self):
        with patch.object(lumi, "verified_user_id", return_value="user-2"), \
             patch.object(lumi, "configured_provider", return_value=FakeProvider()):
            response = self.client.post("/api/lumi/chat", json={
                "question": "¿Cómo preparo mi reporte?",
                "history": [{"role": "user", "content": "Hola"}],
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["source"], "model")
        self.assertIn("1 turnos", response.json()["answer"])

    def test_openai_adapter_sends_bounded_history_without_storing_response(self):
        fake = FakeOpenAIClient()
        with patch("openai.OpenAI", return_value=fake):
            provider = lumi.OpenAIResponsesProvider("test-key", "test-model")
        answer = provider.answer("¿Qué hago?", [lumi.Turn(role="user", content="Se fue la luz")])
        self.assertEqual(answer, "Consejo breve")
        self.assertEqual(fake.last_call["model"], "test-model")
        self.assertEqual(fake.last_call["input"][-1], {"role": "user", "content": "¿Qué hago?"})
        self.assertIs(fake.last_call["store"], False)


if __name__ == "__main__":
    unittest.main()
