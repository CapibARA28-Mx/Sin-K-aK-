# Sin K'ak'

Aplicación Android de orientación durante apagones eléctricos.

## Etapas

1. Frontend: diseño y navegación con datos de ejemplo.
2. Persistencia de datos y backend.
3. IA predictiva y asistente.

`Frontend/` contiene la aplicación móvil. `Backend/` queda reservado para el servidor de etapas posteriores.

## Ejecutar el frontend

Se requiere Node.js 22.13 o posterior y Expo Go compatible con SDK 58 en Android.

```powershell
cd Frontend
npm install
npm run start
```

El tema visual está en `Frontend/src/theme/`. Sus colores se extrajeron de la vista previa de `CONTEXTO/Diseño.fig`.

## Módulos de esta fase

- **Comunicación:** selección de contactos desde la agenda de Android para guardarlos como prioritarios, acceso al marcador y borrador para SMS o WhatsApp.
- **Salud:** fichas de necesidades del hogar, equipos médicos eléctricos y acceso al marcador de emergencias. Ofrece orientación general, sin diagnósticos ni tratamientos.
- **Seguridad:** recomendaciones para antes, durante y después de un apagón, más una lista de preparación.

Los contactos prioritarios se guardan localmente en el teléfono. Las fichas de salud, la lista de seguridad y el borrador del mensaje todavía permanecen en memoria y se pierden al reiniciar la aplicación. Las llamadas y los SMS se abren en las aplicaciones del teléfono y requieren que el usuario los confirme.
