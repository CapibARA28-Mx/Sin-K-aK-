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


class FakeGeminiResponse:
    def raise_for_status(self):
        pass

    def json(self):
        return {"candidates": [{"content": {"parts": [{"text": "Consejo breve"}]}}]}


class FakeGeminiClient:
    def __init__(self, **kwargs):
        self.last_call = None

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def post(self, url, **kwargs):
        self.last_call = (url, kwargs)
        return FakeGeminiResponse()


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

    def test_gemini_adapter_uses_system_instructions_and_history(self):
        fake = FakeGeminiClient()
        with patch.object(lumi.httpx, "Client", return_value=fake):
            answer = lumi.GeminiProvider("test-key", "gemini-3.5-flash-lite").answer(
                "¿Qué hago?", [lumi.Turn(role="assistant", content="Prepara una linterna")]
            )
        self.assertEqual(answer, "Consejo breve")
        url, options = fake.last_call
        self.assertIn("gemini-3.5-flash-lite:generateContent", url)
        self.assertEqual(options["headers"]["x-goog-api-key"], "test-key")
        self.assertIn("Eres Lumi", options["json"]["systemInstruction"]["parts"][0]["text"])
        self.assertEqual(options["json"]["contents"][0]["role"], "model")
        self.assertEqual(options["json"]["contents"][-1]["parts"][0]["text"], "¿Qué hago?")

    def test_configured_provider_selects_gemini(self):
        with patch.dict(lumi.os.environ, {
            "LUMI_PROVIDER": "gemini", "LUMI_MODEL": "gemini-3.5-flash-lite", "GEMINI_API_KEY": "test-key"
        }):
            self.assertIsInstance(lumi.configured_provider(), lumi.GeminiProvider)


if __name__ == "__main__":
    unittest.main()
