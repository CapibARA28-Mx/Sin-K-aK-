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

- **Comunicación:** contactos prioritarios, selección de un contacto de la agenda de Android, acceso al marcador, borrador de SMS y opción de compartir un mensaje.
- **Salud:** fichas de necesidades del hogar, equipos médicos eléctricos y acceso al marcador de emergencias. Ofrece orientación general, sin diagnósticos ni tratamientos.
- **Seguridad:** recomendaciones para antes, durante y después de un apagón, más una lista de preparación.

Los datos de estos módulos permanecen en memoria mientras la aplicación está abierta. Se perderán al reiniciarla hasta que se implemente la etapa de almacenamiento. Las llamadas y los SMS se abren en las aplicaciones del teléfono y requieren que el usuario los confirme.
