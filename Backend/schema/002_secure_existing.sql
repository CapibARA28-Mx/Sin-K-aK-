-- Sin K'ak' - migración de seguridad para una base con el esquema anterior.
-- Los perfiles anteriores quedan sin dueño asignado y no serán visibles por la API.
-- Después de crear cuentas, un administrador debe asociar cada registro legacy
-- con su auth.users.id correcto. No asignes todos los perfiles a una sola cuenta.
begin;

alter table public.home_profiles
  add column if not exists user_id uuid references auth.users(id) on delete cascade;
-- La columna antigua se conserva para identificar registros previos, pero los
-- hogares nuevos ya se identifican mediante user_id.
alter table public.home_profiles alter column device_id drop not null;
create unique index if not exists idx_home_profiles_user_id
  on public.home_profiles (user_id) where user_id is not null;

alter table public.food_catalog
  add column if not exists outage_review_after_hours_fridge integer not null default 4
  check (outage_review_after_hours_fridge > 0);
alter table public.food_catalog
  add column if not exists outage_review_after_hours_freezer integer not null default 24
  check (outage_review_after_hours_freezer > 0);

-- Antes de reemplazar las políticas, impedir cualquier acceso público a tablas
-- privadas mientras se ejecuta esta transacción.
revoke all on public.home_profiles, public.outage_sessions, public.outage_module_checks,
  public.household_foods, public.cfe_reports, public.health_profiles,
  public.priority_contacts, public.safety_items from anon;
grant select, insert, update, delete on public.home_profiles, public.outage_sessions,
  public.outage_module_checks, public.household_foods, public.cfe_reports,
  public.health_profiles, public.priority_contacts, public.safety_items to authenticated;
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

