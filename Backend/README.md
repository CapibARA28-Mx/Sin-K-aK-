# Backend de Sin K'ak'

API en Python con FastAPI y conexión a Supabase, preparada para los servicios posteriores de Lumi y predicción. El esquema SQL está en [`schema/001_initial.sql`](schema/001_initial.sql). La app Android se comunica directamente con Supabase Auth y Data API para sincronizar Salud, Seguridad y Comunicación con las políticas de acceso por usuario.

## Preparar Supabase

1. **Para el proyecto Supabase ya existente**, ejecuta `schema/002_secure_existing.sql` en el **SQL Editor**. La comprobación de solo lectura mostró que aún tiene el esquema anterior y que permite consultar un perfil de hogar sin iniciar sesión. Esta migración cierra el acceso público y deja los perfiles anteriores aislados porque todavía no tienen `user_id`. Después habrá que asociar cada perfil con la cuenta correcta; la migración no adivina quién es el dueño.
2. Para una instalación totalmente nueva, ejecuta únicamente `schema/001_initial.sql`. La clave publicable no puede crear tablas ni políticas.
3. Configura **Authentication → Providers → Email** para las cuentas con correo y contraseña. Si se exige confirmar el correo, cada usuario debe confirmarlo antes de iniciar sesión. La clave publicable por sí sola no identifica al usuario.

## Iniciar la API

Desde `Backend`, con Python 3.10 o superior:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

`Backend/.env` contiene `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`. `Frontend/.env` contiene las dos variables `EXPO_PUBLIC_...` de Expo. Esos archivos no se suben a Git; los `.env.example` documentan los nombres sin valores reales. Para usar la app en otro equipo, hay que crear allí sus propios archivos `.env`.

## Comprobaciones disponibles

- `GET http://127.0.0.1:8000/health`: comprueba que FastAPI inició.
- `GET http://127.0.0.1:8000/health/supabase`: consulta una columna del esquema actual en `food_catalog`; responde 503 si la conexión o el esquema fallan.
- `GET http://127.0.0.1:8000/api/food-catalog`: devuelve el catálogo público. Empieza vacío hasta cargar datos.
- `GET http://127.0.0.1:8000/docs`: documentación interactiva de la API.

El backend Python no necesita estar encendido para sincronizar los tres módulos: el cliente móvil usa su sesión de Supabase Auth y las políticas de seguridad a nivel de fila. Los datos se guardan también por cuenta en el teléfono para poder consultarlos sin conexión mientras la sesión esté disponible; los cambios pendientes se envían cuando vuelve la conexión. El backend Python queda disponible para las funciones futuras que sí necesiten un servidor, como Lumi y la IA predictiva.
