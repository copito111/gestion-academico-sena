# Gestión Académica SENA · Arquitectura en Capas & Servidor Local JSON

Sistema web de **Gestión Académica SENA** desarrollado bajo una **arquitectura en 4 capas** sobre **servidor local JSON (`json-server`)** y cliente web desacoplado (`front-end/`), integrando los **6 módulos académicos completos**, el módulo **Centro JSON** para inspección y alimentación directa desde el aplicativo, y el catálogo completo de **validaciones e integridad referencial** del sistema Gestión Académica por capas.

Repositorio oficial: [https://github.com/copito111/gestion-academico-sena](https://github.com/copito111/gestion-academico-sena)

---

## 1. Arquitectura en Capas (Cliente, Servicio, Backend y Base de Datos JSON)

El aplicativo separa claramente las responsabilidades en cuatro niveles de comunicación:

![Arquitectura en Capas: Cliente, Servicio, Backend y Base de Datos](docs/images/arquitectura-capas-flujo.jpg)

![Arquitectura en Capas: Comunicación y Protocolos](docs/images/arquitectura-capas-protocolos.jpg)

| Capa | Ubicación en el proyecto | Responsabilidad principal |
| :--- | :--- | :--- |
| **1. Capa de Cliente (Frontend UI)** | [`front-end/index.html`](front-end/index.html), [`front-end/styles.css`](front-end/styles.css), [`front-end/app.js`](front-end/app.js) | Renderiza la interfaz institucional SENA, captura acciones del usuario, muestra alertas toast y ejecuta validación instantánea campo a campo. |
| **2. Capa de Servicio (API / Comunicación HTTP)** | [`front-end/services/api.js`](front-end/services/api.js) | Centraliza todas las peticiones HTTP/REST (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) usando **Fetch API** con `async/await` y manejo estructurado de códigos HTTP (`200`, `201`, `400`, `404`, `500`). |
| **3. Capa de Negocio y Backend Local** | [`front-end/services/validators.js`](front-end/services/validators.js), [`front-end/services/json-center.js`](front-end/services/json-center.js), [`server/package.json`](server/package.json) | Aplica las reglas de negocio, validación de esquemas/duplicados/integridad referencial, remapeo de IDs y rollback compensatorio, interactuando con el servidor REST local `json-server` en el puerto `3000`. |
| **4. Capa de Persistencia (Base de Datos JSON)** | [`server/db.json`](server/db.json) | Almacenamiento persistente en formato JSON con las 6 colecciones académicas (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`). |

---

## 2. Los 6 Módulos Académicos + Módulo Centro JSON

1. **Programas (`/programas`):** Gestión de oferta formativa (Tecnólogo, Técnico, Especialización, Curso Corto) con código único case-insensitive (`ADSO`, `DSI`, códigos SENA) y duración entre 1 y 120 meses.
2. **Aprendices (`/aprendices`):** CRUD completo, búsqueda por nombre/documento/correo/ciudad, filtro por estado y cambio rápido `Activo` ↔ `Inactivo` vía `PATCH /aprendices/:id`.
3. **Instructores (`/instructores`):** Gestión de planta docente, especialidad, validación de documento único y activación/desactivación vía `PATCH /instructores/:id`.
4. **Cursos (`/cursos`):** Administración de cursos, intensidad horaria (`1` a `1000` horas), estado (`Disponible`, `En Curso`, `Cerrado`) e instructor asignado con validación de instructor activo.
5. **Matrículas (`/matriculas`):** Vinculación de aprendices **activos** a cursos **no cerrados**, prevención de matrículas vigentes duplicadas, edición y acceso directo a calificación.
6. **Calificaciones (`/calificaciones`):** Registro y edición de notas (`0.0` a `5.0`), resaltado visual `Aprobada` (≥ 3.0) / `Bajo 3.0`, una sola calificación por matrícula activa y verificación de fecha no anterior a la matrícula.
7. **Centro JSON (Módulo #7):**
   - **Recibir e inspeccionar:** Consulta en vivo de `server/db.json` completo o de cualquiera de las 6 colecciones con filtros query opcionales, resaltado de sintaxis JSON, copia al portapapeles y descarga en `.json`.
   - **Alimentar el servidor:** Carga de archivos `.json`, 6 plantillas listas para probar, formateo automático, validación estricta de esquema, **orden topológico** (`programas` → `instructores` → `aprendices` → `cursos` → `matriculas` → `calificaciones`), **remapeo dinámico de llaves foráneas** y **rollback compensatorio en orden inverso** ante fallos parciales.

---

## 3. Validaciones Aplicadas (Estándar Gestión Académica por Capas)

- **Validación instantánea inline (cero casillas vacías):** Todos los campos de los 6 módulos son obligatorios con feedback en vivo (`input`, `change`, `blur`, `paste`), `aria-invalid` y mensajes específicos en español debajo de cada campo.
- **Diseño responsivo multidispositivo:** Optimizado para móviles pequeños (`<=480px`), móviles/tablets (`<=860px` y `<=1120px`), escritorio, televisores Full HD (`>=1800px`) y televisores 4K (`>=2560px`), con tipografía ampliada en móvil y botones alineados con áreas táctiles cómodas (`>=46px`).
- **Sincronización previa obligatoria:** Antes de guardar, eliminar o importar lotes, el aplicativo sincroniza el estado vigente desde `http://localhost:3000` para evitar duplicados con datos obsoletos.
- **Reglas estrictas de formato y unicidad:**
  - Documentos (`aprendices`, `instructores`): obligatorios, solo dígitos (`3`–`11`), preservando ceros iniciales, rechazando secuencias idénticas (`11111111`) y duplicados.
  - Teléfonos (`aprendices`): obligatorios, solo dígitos (`7`–`15`), sin dígitos todos iguales.
  - Ciudades (`aprendices`): obligatorias, `2`–`80` letras válidas sin números.
  - Descripciones (`cursos`) y observaciones (`calificaciones`): obligatorias, `3`–`300` caracteres con texto descriptivo válido (mínimo 2 letras).
  - Instructor asignado (`cursos`): obligatorio, debe existir y estar activo.
  - Fechas: obligatorias, formato ISO real (`AAAA-MM-DD`), bloqueo de fechas futuras, edad mínima de 12 años para aprendices y coherencia `calificacion.fecha >= matricula.fechaMatricula`.
  - Códigos de programas y nombres de cursos: obligatorios y únicos sin distinguir mayúsculas/minúsculas.
- **Integridad referencial al eliminar (`DELETE`):** Impide eliminar aprendices o cursos con matrículas asociadas, instructores asignados a cursos o matrículas con calificaciones registradas.
- **Prueba controlada `404 Not Found`:** Botón **Probar 404** en la barra superior que consulta `/aprendices/id-inexistente-404`, captura el `404 Not Found` sin bloquear la app y muestra el diagnóstico en el Centro JSON.

---

## 4. Estructura del Proyecto

```text
gestion academico SENA/
├── server/
│   ├── db.json                  # Base de datos JSON con las 6 colecciones
│   ├── package.json             # Dependencia json-server y scripts start/dev/api
│   └── package-lock.json
├── front-end/
│   ├── index.html               # Interfaz principal (Resumen + 6 módulos + Centro JSON)
│   ├── styles.css               # Estilos institucionales SENA y diseño responsive
│   ├── app.js                   # Controlador UI, CRUD y validación instantánea
│   ├── README.md                # Guía específica del cliente web
│   └── services/
│       ├── api.js               # Capa de servicio HTTP (Fetch + async/await)
│       ├── validators.js        # Reglas de negocio, esquemas e integridad referencial
│       └── json-center.js       # Módulo Centro JSON (visor, plantillas y rollback)
├── tests/
│   ├── validators.test.js       # Pruebas unitarias de negocio, esquemas y rollback
│   └── api-integration.test.js  # Pruebas de integración HTTP contra json-server
├── docs/
│   ├── COMMITS.md               # Convención Conventional Commits y política cero coautores
│   └── images/                  # Diagramas de arquitectura en capas
├── package.json                 # Scripts raíz (install:server, start, api, test)
├── README.md
├── CONTRIBUTING.md              # Flujo main / qa / develop y validación en entorno aislado
├── CHANGELOG.md                 # Registro de versiones e intercambios por rama
└── .gitignore
```

---

## 5. Instalación y Puesta en Marcha

### Requisitos previos
- **Node.js 18+** y **npm** (incluye soporte nativo de `fetch` y `node --test`).

### Pasos de ejecución

1. **Instalar dependencias del servidor local (`server/`):**
   ```powershell
   npm run install:server
   ```
   *(O directamente dentro de `server/`: `cd server; npm install`).*

2. **Iniciar el servidor local JSON junto con el aplicativo web (puerto `3000`):**
   ```powershell
   npm start
   ```
   Esto ejecuta `json-server db.json --static ../front-end --port 3000`.
   - Aplicativo web: **[http://localhost:3000/](http://localhost:3000/)**
   - Endpoints REST: `http://localhost:3000/programas`, `/aprendices`, `/instructores`, `/cursos`, `/matriculas`, `/calificaciones`.

   *(Si prefieres levantar solo la API en `:3000` como en `practica_peticiones`, ejecuta `npm run api` y abre `front-end/index.html` con Live Server o `python -m http.server 5500 --directory front-end`).*

3. **Ejecutar las pruebas automatizadas:**
   ```powershell
   npm test
   ```

---

## 6. Referencia Rápida: HTTP, RESTful, Fetch, Axios y `async/await`

| Concepto | Rol en este proyecto |
| :--- | :--- |
| **HTTP** | Protocolo cliente-servidor sin estado con métodos (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), cabeceras (`Content-Type: application/json`), cuerpo JSON y códigos de estado (`200`, `201`, `400`, `404`, `500`). |
| **API RESTful** | Expone cada colección de `server/db.json` como un recurso uniforme bajo `http://localhost:3000/<coleccion>`. |
| **Fetch API** | Cliente HTTP nativo usado en [`front-end/services/api.js`](front-end/services/api.js); requiere verificar `res.ok` y parsear manualmente la respuesta. |
| **Axios** | Alternativa externa basada en Promesas con parseo automático (`res.data`), rechazo automático en `4xx`/`5xx` e interceptores. |
| **`async` / `await`** | Sintaxis sobre Promesas utilizada en toda la capa de servicio y UI dentro de bloques `try / catch` para mantener flujos asíncronos claros y resilientes. |

### Ejemplo rápido con Fetch (`GET`, `POST`, `PUT`, `PATCH`)

```javascript
// GET — Listar aprendices
const res = await fetch('http://localhost:3000/aprendices');
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const aprendices = await res.json();

// POST — Crear aprendiz
await fetch('http://localhost:3000/aprendices', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    documento: '1009998887',
    nombres: 'María Camila',
    apellidos: 'Gómez Díaz',
    correo: 'maria.gomez@sena.edu.co',
    telefono: '3005554433',
    fechaNacimiento: '2004-03-10',
    ciudad: 'Neiva',
    estado: 'Activo'
  })
});

// PATCH — Cambiar estado de un aprendiz
await fetch('http://localhost:3000/aprendices/1', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ estado: 'Inactivo' })
});
```

---

## 7. Trazabilidad y Flujo de Ramas

Este repositorio sigue estrictamente el flujo de ramas y calidad documentado en:
- [`CONTRIBUTING.md`](CONTRIBUTING.md): flujo `feat/*` / `test/*` / `docs/*` → `develop` → `qa` (validación obligatoria en entorno aislado con `git worktree`) → `main` (`vX.Y.Z`).
- [`docs/COMMITS.md`](docs/COMMITS.md): formato Conventional Commits, cuenta única `copito111` y política estricta de **cero coautores**.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones y tabla de intercambios entre ramas.
