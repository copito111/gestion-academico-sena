# Changelog

Todos los cambios relevantes realizados en **Gestión Académica SENA - Arquitectura en Capas & Servidor Local JSON** se registran en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), el versionado [Semantic Versioning](https://semver.org/lang/es/) y el estándar de commits definido en [`docs/COMMITS.md`](docs/COMMITS.md).

> **Autoría y verificación:** Todo cambio, release y Pull Request registrado en este proyecto pertenece exclusivamente a la cuenta de GitHub **`copito111`**, **sin coautores** (`Co-Authored-By` prohibido).

---

## [Unreleased]

Sin cambios pendientes por publicar.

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
