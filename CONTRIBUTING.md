# Guía de Contribución, Flujo de Ramas y Pull Requests (`CONTRIBUTING.md`)

Este documento establece las normas obligatorias para gestionar ramas, Pull Requests (PR), releases y control de cambios en **Gestión Académica SENA - Arquitectura en Capas & Servidor Local JSON** (`https://github.com/copito111/gestion-academico-sena`).

> **Regla absoluta de autoría y verificación:**
> 1. **Cero coautores:** No se deben añadir coautores (`Co-Authored-By`) en commits, merges de Pull Requests, notas de release ni en la documentación.
> 2. **Cuenta única verificada (`copito111`):** Todos los commits, Pull Requests y releases deben ejecutarse y verificarse exclusivamente bajo la cuenta de GitHub **`copito111`**, tanto en local como en remoto.

---

## 1. Estándar de Commits

Todo commit debe cumplir estrictamente con [`docs/COMMITS.md`](docs/COMMITS.md):

```text
tipo(alcance): descripción corta
```

---

## 2. Flujo de Ramas (`main`, `qa`, `develop`)

### 2.1. Rol de cada rama

| Rama | Propósito | Estado / Estabilidad | Quién puede recibir cambios |
| :--- | :--- | :--- | :--- |
| `main` | Producción y releases oficiales etiquetados (`vX.Y.Z`). | Siempre estable y desplegable. | Únicamente vía Pull Request desde `qa` o `hotfix/*`. |
| `qa` | Validación funcional, pruebas integrales en **entorno aislado** y control de calidad previo a promover a `main`. | Candidata a release (`RC`). | Únicamente vía Pull Request desde `develop` (o retroalimentación de `hotfix/*`). |
| `develop` | Integración continua de nuevas funcionalidades, pruebas y documentación. | En desarrollo activo. | Vía Pull Request desde ramas `feat/*`, `fix/*`, `test/*`, `docs/*`, `refactor/*`. |

### 2.2. Diagrama de flujo e intercambio entre ramas

```text
  feat/* / fix/* / test/* / docs/*
                │
                ▼  (PR revisado y verificado por copito111)
             develop  ──► [Registrar en CHANGELOG.md: develop]
                │ ▲
                │ │  (Sincronización qa → develop SOLO tras validar en entorno aislado)
                ▼ │
               qa     ──► [Validación OBLIGATORIA en entorno aislado + CHANGELOG.md]
                │
                ▼  (PR de lanzamiento + tag/release verificado)
              main    ──► [Producción + Release vX.Y.Z + registro en CHANGELOG.md: qa → main]
```

### 2.3. Validación Obligatoria en Entorno Aislado (Rama `qa`)

Antes de promover cambios desde `qa` hacia `main` (o devolver ajustes hacia `develop`), el aplicativo debe validarse **siempre en un entorno aislado**:

1. **Crear un entorno aislado limpio** con `git worktree`:
   ```powershell
   git worktree add ../gestion-academico-sena-qa qa
   cd ../gestion-academico-sena-qa
   ```
2. **Instalar dependencias desde cero** dentro del entorno aislado:
   ```powershell
   npm --prefix server ci
   ```
3. **Ejecutar la batería completa de pruebas automatizadas y verificación HTTP**:
   ```powershell
   npm test
   ```
   - Validar las 6 colecciones (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`), formatos, duplicados, integridad referencial, módulo **Centro JSON** (orden topológico, remapeo de llaves foráneas y rollback) y métodos HTTP reales (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `404`).
4. **Limpiar el entorno aislado al terminar**:
   ```powershell
   cd "../gestion academico SENA"
   git worktree remove ../gestion-academico-sena-qa
   ```

> **Regla de bloqueo:** Si la validación en entorno aislado falla o no se ejecuta en `qa`, queda prohibido promover cambios hacia `main`.

---

## 3. Plantilla Obligatoria de Pull Requests

Todos los Pull Requests en `copito111/gestion-academico-sena` deben incluir **únicamente** estas dos secciones, con viñetas `- ` y sin coautores:

```markdown
## Descripción del cambio
- Primer cambio implementado, corregido o promovido.
- Segundo cambio relevante.

## Commits incluidos
- `<hash>` `tipo(alcance): descripción corta`
```
