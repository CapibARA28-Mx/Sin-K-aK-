# Esquema de Supabase

`schema.sql` es el esquema base actual. `002_auth_rls.sql` lo adapta para cuentas de Supabase Auth: un hogar por cuenta, políticas por usuario y escritura de imágenes dentro de la carpeta del usuario. `003_dashboard_state.sql` agrega el estado sincronizado del dashboard. Para una instalación nueva, ejecuta los tres archivos en ese orden. En una base que ya tiene `schema.sql` y `002_auth_rls.sql`, ejecuta solo `003_dashboard_state.sql`. No vuelvas a ejecutar `schema.sql` después: vuelve a crear las políticas temporales de acceso abierto.

| Módulo | Tablas |
| --- | --- |
| Dashboard | `home_profiles.dashboard_state` (estado actual); `outage_sessions` y `outage_module_checks` reservadas para historial de eventos |
| Salud | `health_profiles` |
| Seguridad | `safety_items`, `home_profiles.meeting_place` |
| Comunicación | `priority_contacts`, `home_profiles.message_draft` |
| Alimentos | `food_catalog`, `household_foods` |
| Reportes | `cfe_reports` |

Después de aplicar `002_auth_rls.sql`, cada hogar nuevo pertenece a `auth.users.id`. Las políticas de seguridad a nivel de fila permiten a una sesión autenticada acceder solo a los registros de su hogar. Los perfiles anteriores sin `user_id` requieren asociación administrativa si se van a conservar. `food_catalog` y la lectura del bucket `food-images` son públicos; la escritura de archivos requiere la ruta `<user_id>/nombre-de-archivo`.

`001_initial.sql` y `002_secure_existing.sql` pertenecen a una propuesta anterior, con nombres de columnas y privacidad de imágenes distintos. No los combines con la ruta actual `schema.sql` → `002_auth_rls.sql` → `003_dashboard_state.sql`.
