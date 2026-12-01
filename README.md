# Sin K'ak'

Aplicación Android de orientación durante apagones eléctricos.

## Etapas

1. Frontend Android: módulos, navegación y guardado local de datos.
2. Cuentas con Supabase Auth y sincronización de Salud, Seguridad y Comunicación. **Etapa actual.**
3. Asistente con Gemini y simulador predictivo con datos inventados. **Simulación disponible; pronóstico real pendiente de datos verificados.**

`Frontend/` contiene la aplicación móvil y se comunica con Supabase para las cuentas y los tres módulos sincronizados. `Backend/` contiene el esquema SQL y la API Python de Lumi. Lumi muestra guías locales si no hay servidor; las respuestas nuevas requieren configurar un proveedor de IA en el backend.

## Ejecutar el frontend

Se requiere Node.js 22.13 o posterior y Expo Go compatible con SDK 58 en Android.

```powershell
cd Frontend
npm install
npm run start
```

Escanea el código QR con Expo Go en Android. Dentro de `Frontend/`, ejecuta `npm run typecheck` para comprobar los tipos y `npm test` para revisar cálculos de alimentos y formatos de teléfono.

Antes de probar la sincronización, crea `Frontend/.env` siguiendo `Frontend/.env.example`. En el proyecto Supabase con `Backend/schema/schema.sql`, aplica después `Backend/schema/002_auth_rls.sql`. Inicia sesión con una cuenta de Supabase Auth. Si ya había datos de estos módulos en el teléfono, usa la opción de importación que aparece después de iniciar sesión.

El tema visual está en `Frontend/src/theme/`. Sus colores se extrajeron de la vista previa de `Diseño.fig`.

## Módulos disponibles

- **Dashboard:** estado de preparación o apagón, cronómetro y acceso a los módulos.
- **Comunicación:** hasta cinco contactos prioritarios importados de la agenda o añadidos manualmente; prepara mensajes y abre SMS, WhatsApp o el marcador del teléfono.
- **Salud:** fichas de necesidades del hogar, equipos médicos eléctricos y acceso al marcador de emergencias. Ofrece orientación general, sin diagnósticos ni tratamientos.
- **Seguridad:** recomendaciones para antes, durante y después de un apagón, más un plan de preparación.
- **Alimentos:** inventario, prioridades de revisión y guía para cortes de energía. La búsqueda opcional en Open Food Facts requiere internet.
- **Reportes:** borrador y resumen para comunicar una falla a CFE; permite copiar datos y abrir canales externos, pero no envía reportes automáticamente.
- **Lumi:** preguntas abiertas mediante la API Python cuando hay un proveedor de IA configurado; guías revisadas disponibles como alternativa local.
- **Simulador predictivo:** al abrir el dashboard, consulta la ubicación y el clima previsto para 24 horas y muestra arriba de los módulos un porcentaje de prueba. El modelo se entrenó con registros sintéticos de Centro, Tabasco; el porcentaje no mide el riesgo real ni es una alerta.

## Datos y sincronización

Los contactos prioritarios, las fichas de Salud, el plan de Seguridad, el borrador de mensaje y el punto de encuentro se guardan por cuenta en Supabase. Hay una copia local por cuenta para consultarlos sin conexión mientras la sesión esté disponible; los cambios pendientes se reintentan al recuperar internet. Las fichas de Salud locales usan el almacenamiento seguro del dispositivo. La importación de datos anteriores requiere confirmación y no elimina la copia original.

El estado y la hora del apagón, el inventario de Alimentos, el avance del dashboard y el borrador de Reportes permanecen locales y separados por cuenta. La conversación de Lumi permanece solo durante la sesión.

Las llamadas y los mensajes se abren en las aplicaciones del teléfono y requieren que la persona confirme el envío.
