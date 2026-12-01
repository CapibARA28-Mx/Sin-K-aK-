# Backend de Sin K'ak'

API en Python con FastAPI y conexión a Supabase. Incluye Lumi y un simulador predictivo entrenado exclusivamente con datos inventados. El esquema actual está en [`schema/schema.sql`](schema/schema.sql) y su migración de acceso por cuenta en [`schema/002_auth_rls.sql`](schema/002_auth_rls.sql). La app Android se comunica directamente con Supabase Auth y Data API para sincronizar Salud, Seguridad y Comunicación.

## Preparar Supabase

1. Si el proyecto ya tiene `schema/schema.sql` y `schema/002_auth_rls.sql`, ejecuta `schema/003_dashboard_state.sql` en el **SQL Editor**. Si es una instalación nueva, ejecuta `schema/schema.sql`, `schema/002_auth_rls.sql` y `schema/003_dashboard_state.sql` en ese orden. El esquema base tiene políticas temporales abiertas: no dejes la instalación a medias. La clave publicable no puede crear tablas ni políticas.
2. Los perfiles creados antes del inicio de sesión tienen `user_id` vacío. Asócialos a la cuenta correcta de forma administrativa si necesitas conservarlos; la migración no puede adivinar a quién pertenecen. No vuelvas a ejecutar `schema/schema.sql` después de la migración porque reinstala las políticas temporales.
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
- `POST http://127.0.0.1:8000/api/lumi/chat`: responde preguntas de Lumi. Requiere `Authorization: Bearer <token de Supabase Auth>`; no acepta la clave publicable como identidad.
- `GET http://127.0.0.1:8000/api/predictive/current?latitude=17.99&longitude=-92.93`: obtiene el pronóstico meteorológico de 24 horas de Open-Meteo para una ubicación aproximada y lo aplica al modelo de prueba. Requiere una sesión de Supabase Auth y **no produce probabilidades reales de apagón**.
- `GET http://127.0.0.1:8000/api/predictive/demo?scenario=calma`: ruta de prueba para comparar escenarios; no aparece en la app.
- `GET http://127.0.0.1:8000/docs`: documentación interactiva de la API.

## Simulación predictiva

`data/predictive_demo_centro_tabasco.csv` contiene 1,765 días inventados de Centro, Tabasco, cada uno marcado con `source=synthetic_demo`. Se puede regenerar con `python scripts/generate_predictive_demo.py`. Al abrir el dashboard, Android solicita permiso de ubicación mientras se usa la app. Envía coordenadas redondeadas a dos decimales a esta API; la API las envía a Open-Meteo para obtener las siguientes 24 horas. Suma la lluvia, toma el viento máximo y considera la temporada del mes actual. El modelo de prueba se entrena con los registros inventados y combina esas condiciones para mostrar un porcentaje simulado. No se guarda la ubicación. El dataset nunca se mezcla con datos reales de Supabase. Los porcentajes reflejan solo las reglas usadas para generar los ejemplos: **no miden la probabilidad real de un apagón**. No se envían alertas basadas en ellos.

Cuando se consigan registros verificables de interrupciones, habrá que preparar un dataset independiente, validar que la ubicación y las fechas coincidan, entrenar de nuevo y evaluar con periodos posteriores antes de presentar un pronóstico real.

## Activar Lumi

Lumi conserva guías revisadas en el teléfono cuando no hay servidor. Para generar respuestas nuevas con Gemini, crea una clave en Google AI Studio y configura `Backend/.env`:

```dotenv
LUMI_PROVIDER=gemini
LUMI_MODEL=gemini-3.5-flash-lite
GEMINI_API_KEY=<clave privada del proyecto>
```

También se conserva el adaptador de OpenAI como opción alternativa:

```dotenv
LUMI_PROVIDER=openai
LUMI_MODEL=gpt-6-luna
OPENAI_API_KEY=<clave privada del proyecto>
```

No pongas `GEMINI_API_KEY` ni `OPENAI_API_KEY` en `Frontend/.env` ni uses el prefijo `EXPO_PUBLIC_` para esas claves. En `Frontend/.env`, configura `EXPO_PUBLIC_LUMI_API_URL` con la dirección HTTPS pública del servidor Python, o con la dirección local accesible desde tu Android durante las pruebas. `localhost` en el teléfono apunta al teléfono, no a la computadora. La API verifica la sesión de Supabase antes de llamar al modelo, aplica un límite básico por usuario en esta instancia y no guarda la conversación en el servidor. Antes de desplegar varias instancias, sustituye ese límite por uno compartido. No consulta automáticamente datos de Salud ni contactos.

La pantalla indica cuándo muestra una guía local y cuándo obtuvo respuesta del modelo. Para probar desde un celular, inicia el servidor con `uvicorn app.main:app --host 0.0.0.0 --reload` y usa una URL accesible desde el teléfono. El celular y la computadora deben estar en la misma red para usar una dirección local. Python 3.12 y las dependencias del backend ya están instalados en este equipo; el entorno virtual local es `Backend/.venv` y no entra en Git.

El backend Python no necesita estar encendido para sincronizar los módulos y el dashboard: el cliente móvil usa su sesión de Supabase Auth y las políticas de seguridad a nivel de fila. Los datos se guardan también por cuenta en el teléfono para poder consultarlos sin conexión mientras la sesión esté disponible; los cambios pendientes se envían cuando vuelve la conexión. Lumi necesita el servidor Python y un proveedor configurado para generar respuestas nuevas. El simulador predictivo necesita el servidor Python y conexión a Open-Meteo, pero no usa Gemini.
