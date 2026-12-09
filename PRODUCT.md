# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Coordinadores académicos, instructores y aprendices del **SENA de Colombia** (*Servicio Nacional de Aprendizaje*) que administran y consultan registros formativos desde escritorio, tablet, celular o pantallas grandes/TV.
- **Job to be done:** Registrar, consultar, actualizar, activar/desactivar y auditar programas, aprendices, instructores, cursos, matrículas y calificaciones sin errores de datos ni pérdida de información entre recargas.

## Product Purpose

Centralizar la gestión académica de un centro de formación SENA sobre una arquitectura en 4 capas con servidor local JSON (`server/server.mjs` + `server/db.json`), garantizando validaciones estrictas en cada casilla, integridad referencial y acceso directo a los datos JSON en tiempo real mediante el módulo **Centro JSON**.

## Positioning

A diferencia de un CRUD estático o un `json-server` sin reglas, combina persistencia atómica anti-caché en JSON puro con las mismas validaciones de negocio e integridad referencial de un backend empresarial por capas, incluyendo importación masiva con orden topológico, remapeo de llaves foráneas y rollback compensatorio.

## Operating Context

- Ejecución local inmediata con Node.js (`npm start` en puerto `3000`) sin depender de motores SQL externos ni Docker.
- Acceso desde navegadores de escritorio (Brave/Chrome) y dispositivos móviles/tablets/TV mediante red LAN o túnel HTTPS (Cloudflare Tunnel).
- Flujo de trazabilidad Git profesional (`main`, `qa`, `develop`, Pull Requests bajo `copito111` sin coautores y validación obligatoria en entorno aislado con `git worktree`).

## Capabilities and Constraints

- **6 módulos académicos completos:** `programas`, `aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones` con operaciones `GET`, `POST`, `PUT`, `PATCH` y `DELETE`.
- **Módulo #7 Centro JSON:** consulta con filtros query, resaltado de sintaxis, copia/descarga de `db.json`, carga de archivos `.json`, 6 plantillas, prueba controlada `404` e importación por lotes con rollback inverso.
- **Validaciones obligatorias y normativa SENA Colombia:** ninguna casilla puede quedar vacía; validación instantánea en `input`, `change`, `blur` y `paste`, unicidad de documentos (`TI`/`CC`/`CE`/`PPT`), códigos y cursos, validación etaria por franjas oficiales del SENA Colombia (`10–13` talento excepcional avalado MEN/Decreto 1290 con CI ≥ 120, `14–15` virtual/Articulación con la Media, `16–17` titulada presencial menor con acudiente, `18–100` sin límite legal de edad máxima para ingreso o graduación), equivalencia de juicio evaluativo **`A · Aprobado` / `D · No Aprobado`**, coherencia temporal de fechas e integridad referencial antes de crear o eliminar.
- **Restricción técnica:** arquitectura 100% basada en JSON local y cliente web sin frameworks pesados (HTML, CSS y JavaScript modular nativo).

## Brand Commitments

- **Nombre:** Gestión Académica SENA.
- **Identidad institucional:** verde SENA con contraste WCAG AA+ (`#247300` para controles interactivos con texto blanco, `#39a900` como acento puntual, verde bosque profundo `#0e1f18` para navegación lateral) y tono claro, profesional y directo en español.

## Evidence on Hand

- Datos semilla completos y válidos (`39` registros distribuidos en las 6 colecciones) en `server/db.json` y `tests/fixtures/seed-db.json`.
- Diagramas de arquitectura en 4 capas en `docs/images/arquitectura-capas-flujo.jpg` y `docs/images/arquitectura-capas-protocolos.jpg`.
- Suite automatizada de `11/11` pruebas unitarias y de integración real en `tests/validators.test.js` y `tests/api-integration.test.js`.

## Product Principles

1. **Cero datos inválidos ni vacíos:** cada casilla informa y bloquea errores antes de persistir.
2. **Persistencia confiable en cualquier dispositivo:** escritura atómica en servidor y cabeceras `no-store` para que recargar en móvil o PC nunca pierda ni oculte cambios.
3. **Claridad operativa sobre ruido técnico:** el usuario ve indicadores y acciones claras; las herramientas JSON y pruebas `404` viven en el Centro JSON.
4. **Lectura cómoda en toda pantalla:** scroll exclusivamente vertical con tarjetas en móvil, rejillas limpias en escritorio y escalado fluido para televisores 4K.

## Accessibility & Inclusion

- Contraste mínimo WCAG 2.2 AA (`>= 4.5:1` en texto normal y botones primarios).
- Objetivos táctiles cómodos (`>= 44px`) en móvil, foco de teclado visible de alto contraste (`3px`), `aria-invalid` / `role="alert"` en errores de formulario y soporte `prefers-reduced-motion`.
