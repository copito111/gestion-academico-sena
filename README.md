# Gestión Académica SENA Colombia · Arquitectura en Capas & Servidor Local JSON

Sistema web de **Gestión Académica dirigido a la comunidad del SENA de Colombia** (*Servicio Nacional de Aprendizaje*: aprendices, instructores y coordinación académica de los centros de formación), desarrollado bajo una **arquitectura en 4 capas** sobre **servidor local JSON con persistencia atómica (`server/server.mjs` + `json-server`)** y cliente web desacoplado (`front-end/`). Integra los **6 módulos académicos completos**, el módulo **Centro JSON** para inspección y alimentación directa desde el aplicativo, y el catálogo completo de **validaciones normativas SENA Colombia e integridad referencial**.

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
6. **Calificaciones (`/calificaciones`):** Registro y edición de notas (`0.0` a `5.0`) con equivalencia al juicio evaluativo oficial del SENA Colombia (**`A · Aprobado`** ≥ 3.0 / **`D · No Aprobado`** < 3.0 — Plan de Mejoramiento), una sola calificación por matrícula activa y verificación de fecha no anterior a la matrícula.
7. **Centro JSON (Módulo #7):**
   - **Recibir e inspeccionar:** Consulta en vivo de `server/db.json` completo o de cualquiera de las 6 colecciones con filtros query opcionales, resaltado de sintaxis JSON, copia al portapapeles y descarga en `.json`.
   - **Alimentar el servidor:** Carga de archivos `.json`, 6 plantillas listas para probar, formateo automático, validación estricta de esquema, **orden topológico** (`programas` → `instructores` → `aprendices` → `cursos` → `matriculas` → `calificaciones`), **remapeo dinámico de llaves foráneas** y **rollback compensatorio en orden inverso** ante fallos parciales.

---

## 3. Validaciones Aplicadas (Estándar Gestión Académica por Capas)

- **Validación instantánea inline (cero casillas vacías):** Todos los campos de los 6 módulos son obligatorios con feedback en vivo (`input`, `change`, `blur`, `paste`), `aria-invalid` y mensajes específicos en español debajo de cada campo.
- **Diseño responsivo multidispositivo:** Optimizado para móviles pequeños (`<=480px`), móviles/tablets (`<=860px` y `<=1120px`), escritorio, televisores Full HD (`>=1800px`) y televisores 4K (`>=2560px`), con tipografía ampliada en móvil y botones alineados con áreas táctiles cómodas (`>=46px`).
- **Sincronización previa obligatoria:** Antes de guardar, eliminar o importar lotes, el aplicativo sincroniza el estado vigente desde `http://localhost:3000` para evitar duplicados con datos obsoletos.
- **Reglas estrictas de formato y unicidad:**
  - Documentos (`aprendices`, `instructores`): obligatorios, solo dígitos (`3`–`11`, compatibles con `TI`, `CC`, `CE` y `PPT` en Colombia), preservando ceros iniciales, rechazando secuencias idénticas (`11111111`) y duplicados.
  - Teléfonos (`aprendices`): obligatorios, solo dígitos (`7`–`15`), sin dígitos todos iguales.
  - Ciudades (`aprendices`): obligatorias, `2`–`80` letras válidas sin números (municipios y ciudades de Colombia).
  - Descripciones (`cursos`) y observaciones (`calificaciones`): obligatorias, `3`–`300` caracteres con texto descriptivo válido (mínimo 2 letras).
  - Instructor asignado (`cursos`): obligatorio, debe existir y estar activo.
  - Fechas y elegibilidad etaria SENA Colombia: obligatorias, formato ISO real (`AAAA-MM-DD`), bloqueo de fechas futuras, validación por franjas oficiales del SENA Colombia (`10` a `100` años con aviso contextual en vivo para talento excepcional `10–13`, Media/Virtual `14–15`, Titulada menor `16–17` y adultos sin tope legal `18–100`) y coherencia `calificacion.fecha >= matricula.fechaMatricula`.
  - Códigos de programas y nombres de cursos: obligatorios y únicos sin distinguir mayúsculas/minúsculas.
- **Integridad referencial al eliminar (`DELETE`):** Impide eliminar aprendices o cursos con matrículas asociadas, instructores asignados a cursos o matrículas con calificaciones registradas.
- **Prueba controlada `404 Not Found`:** Botón **Probar 404** en el módulo **Centro JSON** que consulta `/aprendices/id-inexistente-404`, captura el `404 Not Found` sin bloquear la app y muestra el diagnóstico en tiempo real.

---

## 3.1. Marco Normativo SENA Colombia: Edades de Ingreso, Graduación, Talentos Excepcionales y Juicio Evaluativo

Este aplicativo está diseñado específicamente para la audiencia del **SENA de Colombia** y adopta en [`front-end/services/validators.js`](front-end/services/validators.js) (`evaluateSenaAgeEligibility`) y en el formulario de **Aprendices** las reglas reales de ingreso, graduación y evaluación del país:

### Franjas de edad validadas en el registro de aprendices

| Franja de edad | Estado en el sistema | Modalidad / Alcance SENA Colombia | Requisitos y aviso contextual |
| :--- | :--- | :--- | :--- |
| **`< 10` años** | **Bloqueado** | No admitido | Se rechaza el registro porque no es compatible con la formación técnica/tecnológica del SENA ni con la normativa de protección educativa y laboral infantil en Colombia. |
| **`10 – 13` años** | **Permitido con alerta normativa (`warning`)** | **Talento excepcional (ingreso excepcional SENA / MEN)** | Aplica para niños y preadolescentes con **capacidades y talentos excepcionales** avalados por promoción anticipada (MEN), valoración psicopedagógica / de razonamiento lógico-verbal y **CI ≥ 120–130**, con autorización obligatoria de acudiente legal. |
| **`14 – 15` años** | **Permitido con aviso informativo (`info`)** | **Formación Virtual, Cursos Complementarios y Articulación con la Media** | Edad mínima estándar del SENA Colombia para programas virtuales, complementarios y doble titulación en grados 10.° y 11.° (requiere documento vigente `TI` y acudiente legal). |
| **`16 – 17` años** | **Permitido con aviso informativo (`info`)** | **Formación Titulada Presencial y Virtual (Técnico / Tecnólogo)** | Edad estándar de ingreso a programas titulados presenciales del SENA Colombia (menor de edad, requiere autorización de acudiente legal). |
| **`18 – 100` años** | **Permitido (`success`)** | **Todos los niveles de formación y graduación** | **Sin límite legal de edad máxima** para ingresar ni para graduarse en el SENA Colombia (educación pública gratuita para toda la vida, incluyendo adultos mayores de 60, 70 u 80+ años). |
| **`> 100` años** | **Bloqueado** | Fuera de rango técnico verificable | El tope técnico de `100` años (`minBirthDate: '1920-01-01'`) no restringe el derecho al estudio, sino que protege contra errores tipográficos en el año de nacimiento (ej. escribir `1899`). |

### ¿Por qué se definió esta validación en el contexto SENA Colombia?

1. **Regla general SENA Colombia (`14` y `16` años de ingreso; sin tope máximo para graduarse):**
   - En el SENA Colombia, la **edad mínima estándar** es de **14 años** para formación virtual, cursos cortos/complementarios y *Articulación con la Media* (estudiantes de educación media en convenios institucionales), y de **16 años** para la mayoría de programas de **formación titulada presencial** (Técnico y Tecnólogo), exigiendo siempre documento de identidad colombiano (`TI`, `CC`, `CE` o `PPT`) y autorización del acudiente legal cuando el aprendiz es menor de 18 años.
   - Respecto a la **edad máxima para ingresar o graduarse**, el SENA Colombia **no impone ningún límite superior de edad**: cualquier ciudadano mayor de edad —incluyendo adultos mayores de 80 años— puede inscribirse, formarse y graduarse en igualdad de condiciones. Por esta razón, el sistema **no bloquea a adultos mayores** y únicamente conserva un techo técnico de `100` años para evitar fechas imposibles por error de digitación.

2. **Inclusión justificada de niños y jóvenes con capacidades y talentos excepcionales (`10 – 13` años):**
   - En Colombia, la **Ley 115 de 1994 (Arts. 46–49)** y el **Decreto 1290 de 2009 (Art. 7 — Promoción Anticipada de Grado)**, compilado en el **Decreto 1075 de 2015**, reconocen la flexibilización y aceleración curricular para estudiantes con **capacidades y talentos excepcionales** (conocidos coloquialmente como *"niños cerebritos"*).
   - Cuando un estudiante demuestra alto potencial intelectual y desempeño sobresaliente en pruebas de razonamiento lógico-matemático, verbal y valoración psicopedagógica (**CI ≥ 120–130**, evaluado por profesionales/Unidades de Atención Integral — UAI y el consejo académico institucional), puede cursar grados superiores o finalizar el bachillerato alrededor de los **12–13 años** (con casos documentados en Colombia que acceden a educación técnica o superior a esa edad).
   - **Justificación técnica del umbral `10 – 13` años:** Si el aplicativo hubiera fijado un bloqueo rígido en `14` o `16` años, impediría registrar a estos aprendices con promoción anticipada legalmente avalada. En cambio, abrir la franja `10 – 13` con un **aviso normativo visible en tiempo real** (y bloquear `< 10` años) equilibra inclusión con rigor institucional: permite la matrícula excepcional cuando existe aval MEN/UAI y autorización de acudiente, y advierte inmediatamente al coordinador académico para verificar el soporte documental.

3. **Escala evaluativa oficial SENA Colombia (`A` / `D`):**
   - En **SOFIA Plus**, el SENA Colombia evalúa competencias mediante juicio cualitativo binario: **`A` (Aprobado)** y **`D` (Deficiente / No Aprobado)**, que habilita Plan de Mejoramiento.
   - El módulo de **Calificaciones** conserva la nota numérica colombiana (`0.0` a `5.0`) y muestra automáticamente su equivalencia oficial SENA: **`A · Aprobado`** para notas `>= 3.0` y **`D · No Aprobado`** para notas `< 3.0`.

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
