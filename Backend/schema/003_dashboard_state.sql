-- Estado visible del dashboard por cuenta. Aplicar después de 002_auth_rls.sql.
-- La política home_profiles_own de 002 protege también esta columna.
alter table public.home_profiles
  add column if not exists dashboard_state jsonb;

comment on column public.home_profiles.dashboard_state is
  'Modo, inicio del apagón y módulos revisados de la interfaz Android.';
