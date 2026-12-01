"""Lumi chat endpoint. The model provider is selected only on the server."""

import os
import re
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Literal, Protocol

import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from .supabase_client import get_public_client

router = APIRouter(prefix="/api/lumi", tags=["Lumi"])

INSTRUCTIONS = """Eres Lumi, asistente en español de Sin K'ak', una aplicación Android para prepararse ante apagones eléctricos en México.
Da respuestas breves, claras y prácticas (máximo 120 palabras). Distingue hechos de suposiciones y reconoce cuando no sabes algo.
Puedes orientar hacia los módulos Seguridad, Salud, Comunicación, Alimentos y Reportes, pero no tienes acceso a los datos personales del usuario ni al estado actual de CFE. Nunca afirmes haber enviado un mensaje, hecho una llamada, reportado una falla o predicho cuándo volverá la luz.
Seguridad: ante chispas, humo, fuego o un cable caído, indica alejarse, no tocar cables ni equipos dañados y llamar al 911 desde un lugar seguro si hay peligro. Para una falla de suministro sin peligro visible, en México se puede reportar a CFE al 071.
Salud: si una persona depende de equipo médico eléctrico, remite al plan acordado con su personal de salud y a su contacto de apoyo. Si está en riesgo, indica buscar atención de emergencia. No diagnostiques, prescribas ni sugieras ajustar equipos o medicamentos.
Comunicación: el usuario prepara mensajes para contactos guardados en la app. El envío de SMS o WhatsApp requiere que confirme la acción en su teléfono; WhatsApp necesita internet.
Alimentos: un refrigerador cerrado conserva el frío cerca de 4 horas. No afirmes que un alimento es seguro solo por el tiempo; recomienda revisar la guía del módulo y, ante dudas, desecharlo.
No des instrucciones para manipular instalaciones eléctricas. Si la pregunta está fuera de los apagones o de estos módulos, responde brevemente y redirige a una función pertinente."""

EMERGENCY = re.compile(r"cable ca[ií]do|chispa|humo|incendio|fuego|electrocut|quemad", re.IGNORECASE)
EMERGENCY_ANSWER = (
    "Aléjate del cable o instalación y avisa a las demás personas. "
    "No toques cables ni equipos dañados. Si hay fuego o alguien está en peligro, "
    "llama al 911 desde un lugar seguro. Abre Seguridad para ver los pasos del caso."
)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=800)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    history: list[Turn] = Field(default_factory=list, max_length=8)


class ChatResponse(BaseModel):
    answer: str
    source: Literal["model", "guide"]


class ModelProvider(Protocol):
    def answer(self, question: str, history: list[Turn]) -> str: ...


class OpenAIResponsesProvider:
    def __init__(self, api_key: str, model: str) -> None:
        from openai import OpenAI

        self.client = OpenAI(api_key=api_key, timeout=20.0, max_retries=1)
        self.model = model

    def answer(self, question: str, history: list[Turn]) -> str:
        inputs = [{"role": turn.role, "content": turn.content} for turn in history]
        inputs.append({"role": "user", "content": question})
        response = self.client.responses.create(
            model=self.model,
            instructions=INSTRUCTIONS,
            input=inputs,
            max_output_tokens=350,
            store=False,
        )
        return (response.output_text or "").strip()


class GeminiProvider:
    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    def answer(self, question: str, history: list[Turn]) -> str:
        contents = [
            {"role": "model" if turn.role == "assistant" else "user", "parts": [{"text": turn.content}]}
            for turn in history
        ]
        contents.append({"role": "user", "parts": [{"text": question}]})
        with httpx.Client(timeout=20.0) as client:
            response = client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent",
                headers={"x-goog-api-key": self.api_key},
                json={
                    "systemInstruction": {"parts": [{"text": INSTRUCTIONS}]},
                    "contents": contents,
                    "generationConfig": {"maxOutputTokens": 350},
                },
            )
            response.raise_for_status()
        candidates = response.json().get("candidates", [])
        if not candidates:
            return ""
        parts = candidates[0].get("content", {}).get("parts", [])
        return "".join(part.get("text", "") for part in parts if not part.get("thought")).strip()


def configured_provider() -> ModelProvider:
    name = os.getenv("LUMI_PROVIDER", "").strip().lower()
    if name == "gemini":
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        model = os.getenv("LUMI_MODEL", "gemini-3.5-flash-lite").strip()
        if api_key and model:
            return GeminiProvider(api_key, model)
    if name == "openai":
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        model = os.getenv("LUMI_MODEL", "").strip()
        if api_key and model:
            return OpenAIResponsesProvider(api_key, model)
    raise HTTPException(status_code=503, detail="Lumi aún no tiene un proveedor de IA configurado.")


_requests: dict[str, deque[float]] = defaultdict(deque)
_requests_lock = Lock()


def check_limit(user_id: str) -> None:
    """Small single-process cost guard; use a shared limiter before deployment."""
    now = time.monotonic()
    with _requests_lock:
        recent = _requests[user_id]
        while recent and now - recent[0] > 60:
            recent.popleft()
        if len(recent) >= 6:
            raise HTTPException(status_code=429, detail="Espera un momento antes de volver a preguntar.")
        recent.append(now)


def verified_user_id(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Inicia sesión para usar Lumi.")
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Inicia sesión para usar Lumi.")
    try:
        response = get_public_client().auth.get_user(token)
        user = response.user
    except Exception as error:
        raise HTTPException(status_code=401, detail="La sesión no es válida. Inicia sesión de nuevo.") from error
    if not user:
        raise HTTPException(status_code=401, detail="La sesión no es válida. Inicia sesión de nuevo.")
    return user.id


@router.post("/chat", response_model=ChatResponse)
def chat(body: ChatRequest, authorization: str | None = Header(default=None)) -> ChatResponse:
    user_id = verified_user_id(authorization)
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=422, detail="Escribe una pregunta.")
    if EMERGENCY.search(question):
        return ChatResponse(answer=EMERGENCY_ANSWER, source="guide")

    provider = configured_provider()
    check_limit(user_id)
    try:
        answer = provider.answer(question, body.history)
    except Exception as error:
        raise HTTPException(status_code=503, detail="Lumi no pudo responder ahora. Inténtalo de nuevo.") from error
    if not answer:
        raise HTTPException(status_code=503, detail="Lumi no recibió una respuesta. Inténtalo de nuevo.")
    return ChatResponse(answer=answer, source="model")
