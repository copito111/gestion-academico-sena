# Changelog

Todos los cambios relevantes realizados en **Gestión Académica SENA - Arquitectura en Capas & Servidor Local JSON** se registran en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), el versionado [Semantic Versioning](https://semver.org/lang/es/) y el estándar de commits definido en [`docs/COMMITS.md`](docs/COMMITS.md).

> **Autoría y verificación:** Todo cambio, release y Pull Request registrado en este proyecto pertenece exclusivamente a la cuenta de GitHub **`copito111`**, **sin coautores** (`Co-Authored-By` prohibido).

---

## [Unreleased]

Sin cambios pendientes por publicar.

---

## [1.6.0] - 2026-12-09

Versión publicada en `main` (release [`v1.6.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.6.0)).

### Adaptado a Normativa SENA Colombia (`feat` / `docs` / `test`)
- `feat(validacion):` incorporación de [`evaluateSenaAgeEligibility`](front-end/services/validators.js) con las franjas etarias oficiales del **SENA de Colombia**: bloqueo `< 10` años, admisión excepcional `10–13` años para **capacidades y talentos excepcionales** (MEN Ley 115 de 1994 y Decreto 1290 de 2009 Art. 7, valoración de razonamiento y CI ≥ 120 con acudiente), `14–15` años (virtual, complementaria y *Articulación con la Media*), `16–17` años (titulada presencial/virtual menor con acudiente) y `18–100` años **sin límite legal de edad máxima** para ingresar o graduarse (`98d0e64`, `PR #39`).
- `feat(ui):` aviso normativo en vivo debajo de fecha de nacimiento en **Aprendices** (`#aprendizAgeHint`), etiquetas contextualizadas para documentos colombianos (`TI / CC / CE / PPT`), ciudades de Colombia y equivalencia de juicio evaluativo oficial SENA **`A · Aprobado`** / **`D · No Aprobado`** en **Calificaciones**.
- `docs(repo):` actualización de [`README.md`](README.md) y [`PRODUCT.md`](PRODUCT.md) dirigidos a la audiencia del SENA de Colombia con la justificación técnica y legal de cada umbral etario y de la inclusión de talentos excepcionales.
- `test(validacion):` ampliación de [`tests/validators.test.js`](tests/validators.test.js) cubriendo las 6 franjas de edad del SENA Colombia (`11/11` pruebas aprobadas en entorno aislado).

---

## [1.5.0] - 2026-12-09

Versión publicada en `main` (release [`v1.5.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.5.0)).

### Documentado y Pulido (`feat` / `docs` / `style`)
- `feat(design):` incorporación de [`PRODUCT.md`](PRODUCT.md) (esquema Impeccable v1) y [`DESIGN.md`](DESIGN.md) (tokens YAML normativos y sistema de diseño completo del portal SENA) (`60d13c2`, `PR #34`).
- `style(ui):` pulido visual guiado por capturas reales `impeccable shot` (`1440x900` y `390x844`): eliminación de toasts no solicitados al cargar, cabecera móvil compacta sin truncamiento (`Gestión SENA`), retiro de la marca duplicada en el sidebar de escritorio, chips alineados horizontalmente en móvil y sustitución de colores inline por clases con tokens (`.grade-pass` / `.grade-low`).

---

## [1.4.0] - 2026-12-09

Versión publicada en `main` (release [`v1.4.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.4.0)).

### Corregido y Ampliado (`fix` / `feat` / `test`)
- `fix(server):` incorporación de [`server/server.mjs`](server/server.mjs) con escritura atómica serializada (`.tmp` + `renameSync`) sobre `json-server` sin condiciones de carrera en Windows y cabeceras `Cache-Control: no-store` en todas las respuestas REST para garantizar persistencia al recargar en móvil y escritorio (`145b572`, `PR #29`).
- `fix(api):` blindaje anti-caché (`cache: 'no-store'`) en [`front-end/services/api.js`](front-end/services/api.js), resincronización automática al volver desde `bfcache`/pestaña (`pageshow` / `visibilitychange`) y bloqueo de doble envío al guardar en [`front-end/app.js`](front-end/app.js).
- `feat(db):` ampliación de [`server/db.json`](server/db.json) con **39 registros completos y válidos** en los 6 módulos (`6` programas, `8` aprendices, `5` instructores, `6` cursos, `8` matrículas y `6` calificaciones).
- `test(api):` verificación automatizada de cabecera `no-store` y persistencia real en disco tras reinicio completo del servidor (`10/10` pruebas aprobadas en entorno aislado).

---

## [1.3.0] - 2026-12-09

Versión publicada en `main` (release [`v1.3.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.3.0)).

### Mejorado y Simplificado (`feat` / `style`)
- `feat(ui):` refinamiento visual aplicando la skill global **Impeccable** (`distill` + `craft-floor`, `0` hallazgos en `impeccable detect`): barra superior compacta, eliminación de tarjetas anidadas y barras decorativas unilaterales, tipografía `DM Sans` + `JetBrains Mono`, contraste WCAG AA+ (`#247300`), detalle progresivo de arquitectura en 4 capas y traslado de `Probar 404` a **Centro JSON** (`bb905da`, `PR #24`).
- `feat(ui):` cierre/ocultamiento automático de la barra de navegación (y del menú lateral móvil) al desplazar el scroll hacia abajo, con reaparición suave al subir (`setupScrollNavBehavior` en [`front-end/app.js`](front-end/app.js)).
- `style(ui):` escala estandarizada de `z-index` desde `1000` (`--z-nav: 1000`, `--z-sidebar-overlay: 1050`, `--z-sidebar: 1100`, `--z-modal: 1200`, `--z-toast: 1300`) en [`front-end/styles.css`](front-end/styles.css).

---

## [1.2.0] - 2026-12-09

Versión publicada en `main` (release [`v1.2.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.2.0)).

### Agregado y Mejorado (`feat` / `fix` / `test`)
- `feat(responsive):` transformación de cada fila de tabla (`aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) en una tarjeta vertical individual en móvil (`<=860px`) con etiquetas `data-label` y grilla de botones táctiles, eliminando el desplazamiento horizontal en toda la app y en el Centro JSON (`2e95fc4`, `PR #19`).
- `feat(ui):` lenguaje y jerarquía orientados al usuario final en encabezados, subtítulos, indicadores de estado (`Sistema en línea`, `Datos sincronizados`) y arquitectura en 4 capas (`2e95fc4`).
- `fix(api):` resolución automática de `window.location.origin` en [`front-end/services/api.js`](front-end/services/api.js) (`resolveApiBase`) para funcionar de forma nativa sobre túneles HTTPS y redes LAN desde dispositivos móviles (`b6c9f58`, `PR #16`–`PR #18`).
- `test(fixtures):` aislamiento de los datos semilla de pruebas en [`tests/fixtures/seed-db.json`](tests/fixtures/seed-db.json) para garantizar pruebas deterministas (`10/10`) sin depender del estado vivo de `server/db.json` (`9108ffc`, `PR #19`).

---

## [1.1.0] - 2026-12-09

Versión publicada en `main` (release [`v1.1.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.1.0)).

### Agregado y Mejorado (`feat` / `style` / `test`)
- `feat(validacion):` obligatoriedad total en todas las casillas de los 6 módulos (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) impidiendo guardar campos vacíos (`telefono`, `ciudad`, `fechaNacimiento`, `descripcion`, `instructorId`, `observacion`), con validación instantánea en `input`, `change`, `blur` y `paste` (`11713de`, `PR #9`).
- `style(responsive):` diseño responsivo multidispositivo en [`front-end/styles.css`](front-end/styles.css) para móviles pequeños (`<=480px`), móviles/tablets compactas (`<=860px`), tablets (`<=1120px`), escritorio, televisores Full HD (`>=1800px`) y televisores 4K (`>=2560px`), con tipografía ampliada en móvil (`16.5px`–`17px` base), botones alineados en grilla con área táctil `>=46px` y prevención de desbordamiento horizontal (`b9277db`, `PR #10`).
- `test(validacion):` pruebas exhaustivas en [`tests/validators.test.js`](tests/validators.test.js) comprobando el rechazo de cada casilla vacía y cada formato específico en los 6 módulos (`9/9` pruebas aprobadas) (`fc12e11`, `PR #11`).
- `chore(release):` sincronización de versión `1.1.0` en [`package.json`](package.json) y [`server/package.json`](server/package.json) y validación obligatoria en entorno aislado en `qa`.

---

## [1.0.0] - 2026-12-09

Primera versión oficial publicada en `main` (release [`v1.0.0`](https://github.com/copito111/gestion-academico-sena/releases/tag/v1.0.0)).

### Agregado (`feat` / `build` / `test` / `docs`)
- `chore(repo):` inicialización de la estructura base, `.gitignore`, scripts raíz en [`package.json`](package.json) y ramas permanentes `main`, `develop` y `qa` (`9e2a999`).
- `build(server):` configuración del servidor local RESTful con `json-server` en el puerto `3000` dentro de [`server/package.json`](server/package.json) (`a77dbe1`).
- `feat(db):` creación de [`server/db.json`](server/db.json) con las 6 colecciones académicas (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) (`ec0051e`, `PR #1`).
- `feat(api):` separación de la capa de servicio HTTP ([`front-end/services/api.js`](front-end/services/api.js)) y capa centralizada de reglas de negocio/validaciones ([`front-end/services/validators.js`](front-end/services/validators.js)) replicando las validaciones del Gestión Académica por capas (`0ec704a`).
- `feat(centro-json):` implementación del módulo **Centro JSON** ([`front-end/services/json-center.js`](front-end/services/json-center.js)) con visor resaltado, filtros query, carga de archivos `.json`, plantillas para las 6 colecciones, orden topológico, remapeo dinámico de llaves foráneas y rollback compensatorio (`a1e780b`).
- `feat(ui):` interfaz institucional SENA ([`front-end/index.html`](front-end/index.html), [`front-end/styles.css`](front-end/styles.css), [`front-end/app.js`](front-end/app.js)) con panel de resumen, arquitectura en 4 capas, los 6 módulos CRUD, validación instantánea inline, `PATCH` de estado y prueba controlada `404` (`20447c9`, `PR #2`).
- `test(api):` suite automatizada de 8 pruebas unitarias y de integración real contra `json-server` ([`tests/validators.test.js`](tests/validators.test.js), [`tests/api-integration.test.js`](tests/api-integration.test.js)) (`080769b`, `PR #3`).
- `docs(repo):` incorporación de [`README.md`](README.md), [`CONTRIBUTING.md`](CONTRIBUTING.md), [`docs/COMMITS.md`](docs/COMMITS.md), `CHANGELOG.md` y diagramas de arquitectura en capas en [`docs/images/`](docs/images) (`ee5012e`, `PR #4`).

---

## Registro de Cambios Intercambiados por Rama (`develop` ↔ `qa` ↔ `main`)

Esta tabla registra cada promoción o intercambio de cambios entre las ramas oficiales del flujo descrito en [`CONTRIBUTING.md`](CONTRIBUTING.md).

| Fecha | Rama Origen | Rama Destino | PR / Tag | Tipo(alcance) / Resumen de cambios intercambiados | Cuenta GitHub (`Author` / `Merger`) | Coautores | Verificado Local / Remoto |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-09 | `feat/server-json-local` | `develop` | `PR #1` | `feat(server):` servidor local `json-server` y `server/db.json` con las 6 colecciones | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/frontend-modulos-validaciones` | `develop` | `PR #2` | `feat(ui):` arquitectura por capas en `front-end/`, 6 módulos CRUD, validaciones y Centro JSON | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `test/validaciones-api-json` | `develop` | `PR #3` | `test(api):` 8 pruebas unitarias y de integración HTTP contra `json-server` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `docs/documentacion-trazabilidad` | `develop` | `PR #4` | `docs(repo):` `README.md`, `CONTRIBUTING.md`, `COMMITS.md`, `CHANGELOG.md` y diagramas | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #5` | `release(qa):` promoción inicial a `qa` y validación en entorno aislado (`git worktree`, `npm ci`, `8/8` tests, smoke HTTP `200`/`404`) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.0.0` | `develop` | `PR #6` | `chore(release):` consolidación de `CHANGELOG.md` para versión `1.0.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #7` | `release(qa):` sincronización de notas de release `1.0.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #8` / `v1.0.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.0.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/validaciones-obligatorias-completas` | `develop` | `PR #9` | `feat(validacion):` obligatoriedad en todas las casillas de los 6 módulos y validación al `blur` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/responsive-multidispositivo` | `develop` | `PR #10` | `style(responsive):` adaptación responsiva para móviles, tablets, escritorio y televisores 4K con tipografía y botones optimizados | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `test/validaciones-campos-obligatorios` | `develop` | `PR #11` | `test(validacion):` verificación exhaustiva de casillas obligatorias y formatos (`9/9` pruebas) | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #12` | `release(qa):` promoción de validaciones obligatorias y responsive multidispositivo + validación aislada (`git worktree`, `npm ci`, `9/9` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.1.0` | `develop` | `PR #13` | `chore(release):` consolidación de `CHANGELOG.md`, `README.md` y versión `1.1.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #14` | `release(qa):` sincronización de notas de release `1.1.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #15` / `v1.1.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.1.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `fix/api-origin-tunel` | `develop` | `PR #16` | `fix(api):` soporte automático de `window.location.origin` en túneles HTTPS y LAN (`10/10` pruebas) | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #17` | `release(qa):` promoción de soporte de túnel HTTPS hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #18` | `release(main):` publicación en `main` del origen automático para túneles HTTPS móviles | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/mobile-cards-ux-profesional` | `develop` | `PR #19` | `feat(responsive):` tarjetas verticales en móvil sin scroll horizontal, UX profesional y fixture determinista | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #20` | `release(qa):` promoción de tarjetas móviles y validación en entorno aislado (`git worktree`, `npm ci`, `10/10` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.2.0` | `develop` | `PR #21` | `chore(release):` consolidación de `CHANGELOG.md` y versión `1.2.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #22` | `release(qa):` sincronización de versión `1.2.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #23` / `v1.2.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.2.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/impeccable-distill-nav-scroll` | `develop` | `PR #24` | `feat(ui):` simplificación Impeccable (`0` hallazgos), auto-ocultamiento del nav al bajar scroll y `z-index >= 1000` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #25` | `release(qa):` promoción del rediseño Impeccable y validación en entorno aislado (`git worktree`, `npm ci`, `10/10` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.3.0` | `develop` | `PR #26` | `chore(release):` consolidación de `CHANGELOG.md` y versión `1.3.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #27` | `release(qa):` sincronización de versión `1.3.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #28` / `v1.3.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.3.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `fix/persistencia-cache-datos-sena` | `develop` | `PR #29` | `fix(server):` persistencia atómica anti-caché (`server.mjs`), `no-store` en cliente y 39 registros en los 6 módulos | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #30` | `release(qa):` promoción de persistencia atómica y datos completos + validación aislada (`git worktree`, `npm ci`, `10/10` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.4.0` | `develop` | `PR #31` | `chore(release):` consolidación de `CHANGELOG.md` y versión `1.4.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #32` | `release(qa):` sincronización de versión `1.4.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #33` / `v1.4.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.4.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/impeccable-docs-visual-polish` | `develop` | `PR #34` | `feat(design):` `PRODUCT.md`, `DESIGN.md` y pulido visual tras auditoría de capturas `impeccable shot` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #35` | `release(qa):` promoción de documentación Impeccable y pulido visual + validación aislada (`git worktree`, `npm ci`, `10/10` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.5.0` | `develop` | `PR #36` | `chore(release):` consolidación de `CHANGELOG.md` y versión `1.5.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #37` | `release(qa):` sincronización de versión `1.5.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #38` / `v1.5.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.5.0`** | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `feat/validaciones-sena-colombia-edad-talentos` | `develop` | `PR #39` | `feat(validacion):` franjas de edad SENA Colombia (`10–13` talento excepcional MEN, `14–15` Media/Virtual, `16–17` Titulada, `18–100` sin tope legal), juicio `A`/`D` y justificación en `README.md` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #40` | `release(qa):` promoción de normativa SENA Colombia + validación en entorno aislado (`git worktree`, `npm ci`, `11/11` tests) | `copito111` | Ninguno | Verificado (Entorno aislado OK) |
| 2026-12-09 | `docs/release-1.6.0` | `develop` | `PR #41` | `chore(release):` consolidación de `CHANGELOG.md` y versión `1.6.0` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `develop` | `qa` | `PR #42` | `release(qa):` sincronización de versión `1.6.0` hacia `qa` | `copito111` | Ninguno | Verificado |
| 2026-12-09 | `qa` | `main` | `PR #43` / `v1.6.0` | `release(main):` publicación oficial de **Gestión Académica SENA `v1.6.0`** | `copito111` | Ninguno | Verificado |
