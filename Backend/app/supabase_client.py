"""Public Supabase client. Private rows require a user's Auth JWT and RLS."""

from functools import lru_cache

from supabase import Client, create_client

from .config import get_settings


@lru_cache
def get_public_client() -> Client:
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_publishable_key)
