# Cliente Web · Gestión Académica SENA (`front-end/`)

Interfaz web modular construida con HTML, CSS y JavaScript puro (Fetch API + `async/await`) que implementa las capas de **Cliente (UI)**, **Servicio HTTP** y **Reglas de Negocio/Validación** conectadas al servidor local JSON (`http://localhost:3000`).

## Estructura del cliente

- `index.html`: Panel de resumen, barra de arquitectura en 4 capas, los 6 módulos académicos (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`), el módulo **Centro JSON** y los 6 modales de formulario.
- `styles.css`: Sistema visual institucional SENA (`#39A900`, `#0E1F18`, `#F4F7F5`), tipografía `Plus Jakarta Sans` + `JetBrains Mono`, estados de validación inline y diseño responsivo.
- `services/api.js`: Capa de servicio HTTP (`ApiService`, `ApiError`) encargada de todas las peticiones REST (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) y captura de códigos HTTP (`200`, `201`, `404`, `500`).
- `services/validators.js`: Reglas de negocio centralizadas (esquemas estrictos, formatos, duplicados, fechas, integridad referencial, orden topológico de importación y remapeo de llaves foráneas).
- `services/json-center.js`: Visor con resaltado JSON, filtros query, carga de archivos `.json`, plantillas para las 6 colecciones y alimentación masiva con rollback compensatorio ante fallos parciales.
- `app.js`: Controlador de interfaz, renderizado, búsqueda en vivo, validación instantánea campo a campo y manejo de modales/toasts.

## Ejecución

1. Inicia el servidor local desde la raíz del proyecto (`npm start`) o desde `server/` (`npx json-server db.json --static ../front-end --port 3000`).
2. Abre `http://localhost:3000/` en el navegador (también funciona abriendo `front-end/index.html` con Live Server o `python -m http.server 5500 --directory front-end` mientras `json-server` corre en `:3000`).
