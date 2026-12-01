# Esquema de Supabase

`001_initial.sql` crea las tablas, índices, disparadores, políticas de acceso y el bucket privado `food-images` para una instalación nueva.

| Módulo | Tablas |
| --- | --- |
| Dashboard | `home_profiles`, `outage_sessions`, `outage_module_checks` |
| Salud | `health_profiles` |
| Seguridad | `safety_items`, `home_profiles.meeting_place` |
| Comunicación | `priority_contacts`, `home_profiles.message_draft` |
| Alimentos | `food_catalog`, `household_foods` |
| Reportes | `cfe_reports` |

Cada hogar pertenece a `auth.users.id`. Las políticas de seguridad a nivel de fila permiten a una sesión autenticada acceder solo a los registros de su hogar. `food_catalog` es de lectura pública. Los archivos de `food-images` deben guardarse bajo `<user_id>/nombre-de-archivo`.

`002_secure_existing.sql` está destinado a la versión anterior del esquema. Revoca el acceso de la función `anon`, reemplaza las políticas abiertas y hace privado el bucket. Los perfiles existentes quedan inaccesibles porque su `user_id` es `NULL` hasta que un administrador los asocie a su usuario de Supabase Auth. El campo antiguo `device_id` se conserva para facilitar esa asociación. No ejecutes `001_initial.sql` sobre una base existente como si fuera una migración.
