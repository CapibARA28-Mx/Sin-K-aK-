-- ============================================================================
-- Sin K'ak' - Migración 002: Auth RLS por usuario + índice único user_id
--             + carpeta protegida por usuario en bucket food-images
-- Script idempotente sobre la base ya creada con schema.sql.
-- ============================================================================

-- 1. Columnas e índice único para vincular 1 hogar por cuenta de Supabase Auth
alter table public.home_profiles add column if not exists avatar_url text;
alter table public.home_profiles alter column device_id drop not null;

create unique index if not exists idx_home_profiles_user_id
  on public.home_profiles (user_id)
  where user_id is not null;

-- 2. Función auxiliar para verificar si un profile_id pertenece al usuario actual
create or replace function public.is_my_home_profile(target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.home_profiles
    where id = target_profile_id
      and user_id = auth.uid()
  );
$$;

-- 3. Quitar políticas temporales sin Auth
drop policy if exists "Acceso sin auth home_profiles" on public.home_profiles;
drop policy if exists "Acceso sin auth outage_sessions" on public.outage_sessions;
drop policy if exists "Acceso sin auth outage_module_checks" on public.outage_module_checks;
drop policy if exists "Acceso sin auth household_foods" on public.household_foods;
drop policy if exists "Acceso sin auth cfe_reports" on public.cfe_reports;
drop policy if exists "Acceso sin auth health_profiles" on public.health_profiles;
drop policy if exists "Acceso sin auth priority_contacts" on public.priority_contacts;
drop policy if exists "Acceso sin auth safety_items" on public.safety_items;

-- 4. Políticas RLS privadas por usuario autenticado (auth.uid())
drop policy if exists "home_profiles_own" on public.home_profiles;
create policy "home_profiles_own"
  on public.home_profiles for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "outage_sessions_own" on public.outage_sessions;
create policy "outage_sessions_own"
  on public.outage_sessions for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

drop policy if exists "outage_module_checks_own" on public.outage_module_checks;
create policy "outage_module_checks_own"
  on public.outage_module_checks for all
  to authenticated
  using (
    exists (
      select 1 from public.outage_sessions s
      where s.id = outage_session_id
        and public.is_my_home_profile(s.profile_id)
    )
  )
  with check (
    exists (
      select 1 from public.outage_sessions s
      where s.id = outage_session_id
        and public.is_my_home_profile(s.profile_id)
    )
  );

drop policy if exists "household_foods_own" on public.household_foods;
create policy "household_foods_own"
  on public.household_foods for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

drop policy if exists "cfe_reports_own" on public.cfe_reports;
create policy "cfe_reports_own"
  on public.cfe_reports for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

drop policy if exists "health_profiles_own" on public.health_profiles;
create policy "health_profiles_own"
  on public.health_profiles for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

drop policy if exists "priority_contacts_own" on public.priority_contacts;
create policy "priority_contacts_own"
  on public.priority_contacts for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

drop policy if exists "safety_items_own" on public.safety_items;
create policy "safety_items_own"
  on public.safety_items for all
  to authenticated
  using (public.is_my_home_profile(profile_id))
  with check (public.is_my_home_profile(profile_id));

-- 5. Storage food-images: lectura pública, escritura/borrado solo en carpeta <auth.uid()>/...
drop policy if exists "Subida de imágenes a food-images" on storage.objects;
drop policy if exists "Actualización de imágenes en food-images" on storage.objects;
drop policy if exists "Eliminación de imágenes en food-images" on storage.objects;

drop policy if exists "food_images_insert_own_folder" on storage.objects;
create policy "food_images_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "food_images_update_own_folder" on storage.objects;
create policy "food_images_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "food_images_delete_own_folder" on storage.objects;
create policy "food_images_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
