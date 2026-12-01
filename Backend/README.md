# Backend — Supabase (Sin K'ak')

Esta carpeta contiene el esquema SQL y los datos iniciales para desplegar la base de datos y el almacenamiento de imágenes en **Supabase**.

## Archivos incluidos
- `supabase/schema.sql`: Crea las 9 tablas principales de la aplicación, índices, triggers `updated_at`, el bucket de Storage `food-images` y la activación de RLS.
- `supabase/seed_food_catalog.sql`: Inserta el catálogo inicial de alimentos con referencias de durabilidad (USDA FoodKeeper).

## Tablas principales
1. `home_profiles` — Perfil del hogar, datos base de CFE y borrador/punto de encuentro de comunicación.
2. `outage_sessions` — Sesiones del modo apagón (cronómetro e historial).
3. `outage_module_checks` — Avance de revisión por módulo durante un apagón.
4. `food_catalog` — Catálogo guía de alimentos y tiempos de conservación.
5. `household_foods` — Inventario de alimentos del hogar.
6. `cfe_reports` — Reportes a CFE (borradores, modo de envío y folio).
7. `health_profiles` — Fichas de salud del hogar.
8. `priority_contacts` — Contactos prioritarios.
9. `safety_items` — Lista de verificación de seguridad.

## Bucket de imágenes
- **Nombre:** `food-images` (público para lectura, límite de 5 MB, formatos `jpeg`, `png`, `webp`).

## Variables de entorno (Frontend)
Copia `Frontend/.env.example` a `Frontend/.env` y configura:
```env
EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=TU-ANON-PUBLIC-KEY
```
