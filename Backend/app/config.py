"""Local configuration for the Supabase connection."""

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    supabase_publishable_key: str


@lru_cache
def get_settings() -> Settings:
    url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.netloc or parsed.path:
        raise RuntimeError("SUPABASE_URL debe ser la URL HTTPS del proyecto.")
    if not key.startswith("sb_publishable_"):
        raise RuntimeError("Configura SUPABASE_PUBLISHABLE_KEY en Backend/.env.")
    return Settings(supabase_url=url, supabase_publishable_key=key)
