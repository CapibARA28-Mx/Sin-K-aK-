-- ============================================================================
-- Sin K'ak' - Esquema de Base de Datos y Storage para Supabase (PostgreSQL)
-- Esquema inicial para una instalación nueva. Requiere Supabase Auth.
-- ============================================================================

begin;

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Función y trigger reutilizable para mantener updated_at al día
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Perfil del hogar (Dashboard + datos base de CFE + Comunicación)
-- ----------------------------------------------------------------------------
create table if not exists public.home_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  titular text not null default '',
  numero_servicio_rpu text not null default '',
  direccion_completa text not null default '',
  referencia_visual text not null default '',
  telefono_contacto text not null default '',
  message_draft text not null default 'Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.',
  meeting_place text not null default '',
  perfil_configurado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_home_profiles_updated_at on public.home_profiles;
create trigger trg_home_profiles_updated_at
  before update on public.home_profiles
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Sesiones de apagón (Cronómetro global y modo apagón)
-- ----------------------------------------------------------------------------
create table if not exists public.outage_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'finished')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer,
  created_at timestamptz not null default now()
);

create index if not exists idx_outage_sessions_profile_status
  on public.outage_sessions (profile_id, status);

-- ----------------------------------------------------------------------------
-- 3. Avance de revisión por módulo durante un apagón (Anillos del Dashboard)
-- ----------------------------------------------------------------------------
create table if not exists public.outage_module_checks (
  id uuid primary key default gen_random_uuid(),
  outage_session_id uuid not null references public.outage_sessions(id) on delete cascade,
  module_id text not null check (module_id in ('salud', 'alimentos', 'seguridad', 'comunicacion', 'reportes')),
  reviewed boolean not null default false,
  reviewed_at timestamptz,
  unique (outage_session_id, module_id)
);

-- ----------------------------------------------------------------------------
-- 4. Catálogo guía de alimentos (referencias USDA FoodKeeper)
-- ----------------------------------------------------------------------------
create table if not exists public.food_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  refrigerator_days integer not null check (refrigerator_days > 0),
  freezer_days integer not null default 0 check (freezer_days >= 0),
  outage_review_after_hours_fridge integer not null default 4 check (outage_review_after_hours_fridge > 0),
  outage_review_after_hours_freezer integer not null default 24 check (outage_review_after_hours_freezer > 0),
  default_priority text not null check (default_priority in ('alta', 'media', 'baja')),
  tip text not null default '',
  image_url text,
  source_name text not null default 'USDA FoodKeeper',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Alimentos registrados del hogar (Módulo de Alimentos)
-- ----------------------------------------------------------------------------
create table if not exists public.household_foods (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  catalog_id uuid references public.food_catalog(id) on delete set null,
  name text not null,
  storage_location text not null check (storage_location in ('Refrigerador', 'Congelador')),
  priority text not null check (priority in ('alta', 'media', 'baja')),
  shelf_life_days integer not null check (shelf_life_days > 0),
  days_in_storage integer not null default 0 check (days_in_storage >= 0),
  purchase_date date,
  recorded_at timestamptz not null default now(),
  image_url text,
  note text not null default '',
  reviewed boolean not null default false,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_household_foods_profile
  on public.household_foods (profile_id, priority);

drop trigger if exists trg_household_foods_updated_at on public.household_foods;
create trigger trg_household_foods_updated_at
  before update on public.household_foods
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Reportes a CFE (Módulo de Reportes)
-- ----------------------------------------------------------------------------
create table if not exists public.cfe_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  outage_session_id uuid references public.outage_sessions(id) on delete set null,
  numero_servicio_rpu text not null default '',
  titular text not null default '',
  direccion_completa text not null default '',
  referencia_visual text not null default '',
  telefono_contacto text not null default '',
  outage_date text not null default '',
  outage_start_time text not null default '',
  estimated_duration text not null default '',
  failure_description text not null default '',
  observations text not null default '',
  delivery_mode text not null default 'app' check (delivery_mode in ('app', 'llamada', 'correo')),
  cfe_folio text,
  status text not null default 'draft' check (status in ('draft', 'reported', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cfe_reports_profile
  on public.cfe_reports (profile_id, created_at desc);

drop trigger if exists trg_cfe_reports_updated_at on public.cfe_reports;
create trigger trg_cfe_reports_updated_at
  before update on public.cfe_reports
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Fichas de salud del hogar (Módulo de Salud)
-- ----------------------------------------------------------------------------
create table if not exists public.health_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  name text not null,
  priority text not null default '',
  medications text not null default '',
  equipment text not null default '',
  plan text not null default '',
  support_contact text not null default '',
  support_phone text not null default '',
  equipment_ready boolean not null default false,
  medication_plan_ready boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_health_profiles_updated_at on public.health_profiles;
create trigger trg_health_profiles_updated_at
  before update on public.health_profiles
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Contactos prioritarios (Módulo de Comunicación)
-- ----------------------------------------------------------------------------
create table if not exists public.priority_contacts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  name text not null,
  phone text not null,
  relationship text not null default '',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. Plan y recursos de seguridad (Módulo de Seguridad)
-- ----------------------------------------------------------------------------
create table if not exists public.safety_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.home_profiles(id) on delete cascade,
  item_key text not null,
  label text not null,
  location text not null default '',
  ready boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (profile_id, item_key)
);

drop trigger if exists trg_safety_items_updated_at on public.safety_items;
create trigger trg_safety_items_updated_at
  before update on public.safety_items
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Bucket de Storage para imágenes de alimentos y recursos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'food-images',
  'food-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cada persona usa una carpeta con su auth.uid() dentro del bucket privado.
drop policy if exists "Lectura pública de food-images" on storage.objects;
drop policy if exists "Subida de imágenes a food-images" on storage.objects;
drop policy if exists "Actualización de imágenes en food-images" on storage.objects;
drop policy if exists "Eliminación de imágenes en food-images" on storage.objects;
drop policy if exists "food_images_own_select" on storage.objects;
create policy "food_images_own_select" on storage.objects for select to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_own_insert" on storage.objects;
create policy "food_images_own_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_own_update" on storage.objects;
create policy "food_images_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_own_delete" on storage.objects;
create policy "food_images_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ----------------------------------------------------------------------------
-- 11. Seguridad a nivel de fila (RLS)
-- ----------------------------------------------------------------------------
alter table public.home_profiles enable row level security;
alter table public.outage_sessions enable row level security;
alter table public.outage_module_checks enable row level security;
alter table public.food_catalog enable row level security;
alter table public.household_foods enable row level security;
alter table public.cfe_reports enable row level security;
alter table public.health_profiles enable row level security;
alter table public.priority_contacts enable row level security;
alter table public.safety_items enable row level security;

revoke all on public.home_profiles, public.outage_sessions, public.outage_module_checks,
  public.household_foods, public.cfe_reports, public.health_profiles,
  public.priority_contacts, public.safety_items from anon;
grant select, insert, update, delete on public.home_profiles, public.outage_sessions,
  public.outage_module_checks, public.household_foods, public.cfe_reports,
  public.health_profiles, public.priority_contacts, public.safety_items to authenticated;
grant select on public.food_catalog to anon, authenticated;

-- Catálogo de alimentos: lectura pública, escritura reservada al administrador.
drop policy if exists "Lectura pública de food_catalog" on public.food_catalog;
create policy "Lectura pública de food_catalog"
  on public.food_catalog for select to anon, authenticated
  using (true);

-- La clave publicable no identifica a una persona. Las tablas privadas requieren
-- una sesión de Supabase Auth (incluida una sesión anónima autenticada).
drop policy if exists "Acceso sin auth home_profiles" on public.home_profiles;
drop policy if exists "Acceso sin auth outage_sessions" on public.outage_sessions;
drop policy if exists "Acceso sin auth outage_module_checks" on public.outage_module_checks;
drop policy if exists "Acceso sin auth household_foods" on public.household_foods;
drop policy if exists "Acceso sin auth cfe_reports" on public.cfe_reports;
drop policy if exists "Acceso sin auth health_profiles" on public.health_profiles;
drop policy if exists "Acceso sin auth priority_contacts" on public.priority_contacts;
drop policy if exists "Acceso sin auth safety_items" on public.safety_items;

drop policy if exists "home_profiles_own" on public.home_profiles;
create policy "home_profiles_own" on public.home_profiles for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "outage_sessions_own" on public.outage_sessions;
create policy "outage_sessions_own" on public.outage_sessions for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

drop policy if exists "outage_module_checks_own" on public.outage_module_checks;
create policy "outage_module_checks_own" on public.outage_module_checks for all to authenticated
  using (exists (
    select 1 from public.outage_sessions s join public.home_profiles p on p.id = s.profile_id
    where s.id = outage_session_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.outage_sessions s join public.home_profiles p on p.id = s.profile_id
    where s.id = outage_session_id and p.user_id = (select auth.uid())
  ));

drop policy if exists "household_foods_own" on public.household_foods;
create policy "household_foods_own" on public.household_foods for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

drop policy if exists "cfe_reports_own" on public.cfe_reports;
create policy "cfe_reports_own" on public.cfe_reports for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

drop policy if exists "health_profiles_own" on public.health_profiles;
create policy "health_profiles_own" on public.health_profiles for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

drop policy if exists "priority_contacts_own" on public.priority_contacts;
create policy "priority_contacts_own" on public.priority_contacts for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

drop policy if exists "safety_items_own" on public.safety_items;
create policy "safety_items_own" on public.safety_items for all to authenticated
  using (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.home_profiles p where p.id = profile_id and p.user_id = (select auth.uid())));

commit;
