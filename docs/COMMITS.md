# Guía y Estándar de Commits (`COMMITS.md`)

Este documento define las reglas obligatorias para redactar, estructurar y verificar los commits del proyecto **Gestión Académica SENA - Arquitectura en Capas & Servidor Local JSON** (`https://github.com/copito111/gestion-academico-sena`).

> **Política de autoría única:** En este repositorio **NO se permiten coautores** (`Co-Authored-By`). Todo cambio registrado debe pertenecer y verificarse exclusivamente bajo la cuenta de GitHub **`copito111`**, tanto en el entorno local como en el repositorio remoto.

---

## 1. Formato Base de los Commits

Todos los commits deben seguir la convención **Conventional Commits**:

```text
tipo(alcance): descripción corta
```

### Ejemplos válidos

- `build(server): configurar json-server local en puerto 3000`
- `feat(db): agregar base de datos db.json con las 6 colecciones academicas`
- `feat(api): implementar capa de servicio HTTP y reglas de validacion por capas`
- `feat(centro-json): agregar modulo Centro JSON con visor, plantillas y rollback`
- `feat(ui): construir interfaz SENA con los 6 modulos CRUD y validacion instantanea`
- `test(api): agregar pruebas unitarias de validaciones e integracion HTTP con json-server`
- `docs(repo): documentar arquitectura en capas, validaciones y flujo de trazabilidad`

---

## 2. Tipos Permitidos (`tipo`)

| Tipo | Uso | Impacto en `CHANGELOG.md` |
| :--- | :--- | :--- |
| `feat` | Nueva funcionalidad para el usuario o endpoint de la API. | Agregado (`Added`) |
| `fix` | Corrección de errores o fallos de comportamiento. | Corregido (`Fixed`) |
| `docs` | Cambios exclusivos en documentación (`README.md`, `docs/`, `CHANGELOG.md`, `CONTRIBUTING.md`). | Documentación (`Docs`) |
| `style` | Cambios visuales/CSS o de formato que no alteran la lógica funcional. | Cambiado (`Changed`) |
| `refactor` | Reestructuración interna de código sin agregar funcionalidad ni corregir fallos. | Cambiado (`Changed`) |
| `perf` | Mejoras de rendimiento en consultas, carga o interfaz. | Cambiado (`Changed`) |
| `test` | Incorporación o actualización de pruebas automatizadas o manuales documentadas. | Pruebas (`Tests`) |
| `build` | Cambios en dependencias (`package.json`, `package-lock.json`) o scripts de arranque. | Mantenimiento |
| `ci` | Ajustes en flujos de integración continua o automatización de GitHub. | Mantenimiento |
| `chore` | Tareas rutinarias de mantenimiento o preparación de release. | Mantenimiento |
| `revert` | Reversión de un commit anterior indicando el hash revertido en el cuerpo. | Revertido (`Removed`) |

---

## 3. Alcances del Aplicativo (`alcance`)

- **Backend local y datos:** `server`, `db`, `api`, `config`
- **Frontend general:** `ui`, `dashboard`, `responsive`, `centro-json`, `validacion`
- **Módulos académicos:** `programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`
- **Documentación y flujo:** `repo`, `docs`, `changelog`, `contributing`, `release`

---

## 4. Política Estricta: Cero Coautores

Queda **estrictamente prohibido** incluir líneas `Co-Authored-By:` en commits, merges de Pull Requests, notas de release o documentación.

---

## 5. Verificación de Autoría (`copito111` — Local y Remoto)

```powershell
git config --local user.name "copito111"
git config --local user.email "ctamayo959@gmail.com"
git log --format="%h | Autor: %an <%ae> | Committer: %cn <%ce> | %s"
git remote -v
```
