// Capa de Cliente (UI): estado, renderizado de los 6 módulos, validación instantánea y operaciones CRUD
// Delega HTTP a ApiService (services/api.js), reglas de negocio a ValidationService (services/validators.js)
// y utilidades del módulo Centro JSON a services/json-center.js

const state = {
  programas: [],
  aprendices: [],
  instructores: [],
  cursos: [],
  matriculas: [],
  calificaciones: [],
  serverOnline: false,
  lastImportReport: null
};

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupScrollNavBehavior();
  setupInstantFieldValidation();
  startClock();
  fetchAllData({ showHttpToast: false });
  initDefaultEditorTemplate();

  const btnRefresh = document.getElementById('btnRefreshAll');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => fetchAllData({ showHttpToast: true }));
  }

  const today = ValidationService.getTodayIsoLocal();
  const matFecha = document.getElementById('matFecha');
  const califFecha = document.getElementById('califFecha');
  if (matFecha) matFecha.value = today;
  if (califFecha) califFecha.value = today;

  // Garantiza datos frescos al regresar desde caché bfcache (móviles iOS/Android) o al volver a la pestaña
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      fetchAllData({ showHttpToast: false });
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      fetchAllData({ showHttpToast: false });
    }
  });
});

// ==================== AUTO-OCULTAMIENTO DEL NAV AL BAJAR SCROLL ====================
function setupScrollNavBehavior() {
  const topbar = document.getElementById('mainTopbar') || document.querySelector('.topbar');
  if (!topbar) return;

  let lastScrollY = window.scrollY || 0;
  let ticking = false;

  function onScroll() {
    const currentY = Math.max(0, window.scrollY || 0);
    const delta = currentY - lastScrollY;
    const sidebar = document.querySelector('.sidebar');
    const sidebarOpen = sidebar?.classList.contains('open');

    if (currentY <= 24) {
      topbar.classList.remove('topbar--hidden');
    } else if (delta > 8 && currentY > 56) {
      topbar.classList.add('topbar--hidden');
      if (sidebarOpen) {
        closeMobileSidebar();
      }
    } else if (delta < -6) {
      topbar.classList.remove('topbar--hidden');
    }

    lastScrollY = currentY;
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
}

// ==================== NAVEGACIÓN ====================
function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      switchTab(item.getAttribute('data-tab'));
      closeMobileSidebar();
    });
  });

  const btnToggle = document.getElementById('btnToggleSidebar');
  const btnClose = document.getElementById('btnCloseSidebar');
  const overlay = document.getElementById('sidebarOverlay');

  if (btnToggle) {
    btnToggle.addEventListener('click', () => {
      document.getElementById('mainTopbar')?.classList.remove('topbar--hidden');
      document.querySelector('.sidebar')?.classList.toggle('open');
      overlay?.classList.toggle('open');
    });
  }
  if (btnClose) btnClose.addEventListener('click', closeMobileSidebar);
  if (overlay) overlay.addEventListener('click', closeMobileSidebar);
}

function closeMobileSidebar() {
  document.querySelector('.sidebar')?.classList.remove('open');
  document.getElementById('sidebarOverlay')?.classList.remove('open');
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabName}`);
  });
  document.getElementById('mainTopbar')?.classList.remove('topbar--hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== SINCRONIZACIÓN CON SERVIDOR LOCAL ====================
async function syncStateFromServer() {
  const result = await ApiService.fetchAllCollections();
  const collections = result.data;

  state.programas = [...collections.programas];
  state.aprendices = [...collections.aprendices];
  state.instructores = [...collections.instructores];
  state.cursos = [...collections.cursos];
  state.matriculas = [...collections.matriculas];
  state.calificaciones = [...collections.calificaciones];
  state.serverOnline = true;
  updateServerStatus(true, 'En línea');

  return { state, result };
}

async function fetchAllData({ showHttpToast = false } = {}) {
  updateServerStatus(null, 'Conectando...');
  try {
    const { result } = await syncStateFromServer();
    renderAll();
    if (showHttpToast) {
      notifyHttpSuccess(result, 'Información académica actualizada');
    }
  } catch (err) {
    console.error('Error cargando datos del servidor local:', err);
    state.serverOnline = false;
    updateServerStatus(false, 'Sin conexión');
    notifyHttpError(err, 'No se pudo conectar con el servicio de datos');
  }
}

function updateServerStatus(online, text) {
  const badge = document.getElementById('serverStatus');
  if (badge) {
    badge.className = 'status-badge';
    badge.classList.add(online === true ? 'online' : online === false ? 'offline' : 'checking');
    badge.setAttribute('title', text);
    badge.setAttribute('aria-label', `Estado del servicio: ${text}`);
    const statusText = badge.querySelector('.status-text');
    if (statusText) statusText.textContent = text;
  }

  const sidebarStatus = document.getElementById('sidebarStatusText');
  if (sidebarStatus) {
    sidebarStatus.textContent = online === true ? 'Datos sincronizados' : text;
  }
}

function notifyHttpSuccess(result, message) {
  const httpLabel = ApiService.formatHttpLabel(result?.status || 200, result?.statusText || 'OK');
  showToast(`${httpLabel} — ${message}`, 'success');
}

function notifyHttpError(err, fallbackPrefix = 'Error en la petición') {
  if (err && typeof err.status === 'number' && err.status > 0) {
    const httpLabel = ApiService.formatHttpLabel(err.status, err.statusText);
    const type = err.status === 404 ? 'warning' : 'error';
    showToast(`${httpLabel} — ${err.message.replace(`${httpLabel}: `, '')}`, type);
    return;
  }
  showToast(`${fallbackPrefix}: ${err?.message || 'Verifica que json-server esté activo en :3000'}`, 'error');
}

// ==================== RENDERIZADO DE LOS 6 MÓDULOS ====================
function renderAll() {
  updateBadges();
  renderDashboard();
  filterProgramas();
  filterAprendices();
  filterInstructores();
  filterCursos();
  renderMatriculas();
  renderCalificaciones();
  populateSelects();
  fetchViewerData();
}

function updateBadges() {
  const pairs = [
    ['countBadgeProgramas', state.programas.length],
    ['countBadgeAprendices', state.aprendices.length],
    ['countBadgeInstructores', state.instructores.length],
    ['countBadgeCursos', state.cursos.length],
    ['countBadgeMatriculas', state.matriculas.length],
    ['countBadgeCalificaciones', state.calificaciones.length],
    ['statProgramas', state.programas.length],
    ['statAprendices', state.aprendices.length],
    ['statInstructores', state.instructores.length],
    ['statCursos', state.cursos.length],
    ['statMatriculas', state.matriculas.length],
    ['statCalificaciones', state.calificaciones.length]
  ];
  pairs.forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  });

  const activosEl = document.getElementById('statAprendicesActivos');
  if (activosEl) {
    const activos = state.aprendices.filter(a => a.estado === 'Activo').length;
    activosEl.textContent = `${activos} activos`;
  }
}

function renderDashboard() {
  const recentAp = document.getElementById('dashboardRecentAprendices');
  if (recentAp) {
    const items = [...state.aprendices].slice(-4).reverse();
    recentAp.innerHTML = items.length === 0
      ? '<p class="text-muted">No hay aprendices registrados.</p>'
      : items.map(ap => `
        <div class="list-item">
          <div>
            <div class="list-item-title">${escapeHtml(ap.nombres)} ${escapeHtml(ap.apellidos)}</div>
            <div class="list-item-subtitle">${escapeHtml(ap.documento)} · ${escapeHtml(ap.correo)}</div>
          </div>
          <span class="chip ${ap.estado === 'Activo' ? 'chip-active' : 'chip-inactivo'}">${escapeHtml(ap.estado)}</span>
        </div>
      `).join('');
  }

  const recentCur = document.getElementById('dashboardRecentCursos');
  if (recentCur) {
    const items = state.cursos.slice(0, 4);
    recentCur.innerHTML = items.length === 0
      ? '<p class="text-muted">No hay cursos registrados.</p>'
      : items.map(c => `
        <div class="list-item">
          <div>
            <div class="list-item-title">${escapeHtml(c.nombre)}</div>
            <div class="list-item-subtitle">${escapeHtml(String(c.horas))} horas · ${escapeHtml(c.descripcion || 'Sin descripción')}</div>
          </div>
          <span class="chip chip-neutral">${escapeHtml(c.estado || 'Disponible')}</span>
        </div>
      `).join('');
  }
}

function renderProgramas(list = state.programas) {
  const grid = document.getElementById('gridProgramas');
  if (!grid) return;

  if (list.length === 0) {
    grid.innerHTML = '<p class="text-muted">No se encontraron programas de formación.</p>';
    return;
  }

  grid.innerHTML = list.map(prog => `
    <div class="program-card">
      <div>
        <div class="program-card-top">
          <span class="program-badge">${escapeHtml(prog.codigo)}</span>
          <span class="chip ${prog.estado ? 'chip-active' : 'chip-inactivo'}">${prog.estado ? 'Activo' : 'Inactivo'}</span>
        </div>
        <h3>${escapeHtml(prog.nombre)}</h3>
        <p class="program-meta">Nivel: <strong>${escapeHtml(prog.nivel)}</strong></p>
        <p class="program-meta">Duración: ${escapeHtml(String(prog.duracion))} meses</p>
      </div>
      <div class="program-card-footer">
        <button class="btn btn-secondary btn-sm" onclick="editPrograma('${escapeHtml(String(prog.id))}')">Editar</button>
        <button class="btn btn-danger btn-sm" onclick="deleteRecord('programas', '${escapeHtml(String(prog.id))}')">Eliminar</button>
      </div>
    </div>
  `).join('');
}

function filterProgramas() {
  const q = (document.getElementById('searchPrograma')?.value || '').trim().toLowerCase();
  const list = !q
    ? state.programas
    : state.programas.filter(p =>
        String(p.nombre || '').toLowerCase().includes(q) ||
        String(p.codigo || '').toLowerCase().includes(q) ||
        String(p.nivel || '').toLowerCase().includes(q)
      );
  renderProgramas(list);
}

function renderAprendices(list = state.aprendices) {
  const tbody = document.getElementById('tbodyAprendices');
  if (!tbody) return;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row text-center text-muted">No se encontraron aprendices registrados.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(ap => `
    <tr>
      <td data-label="Documento" class="mono-cell"><strong>${escapeHtml(ap.documento)}</strong></td>
      <td data-label="Aprendiz" class="cell-primary">
        <div class="cell-stack">
          <strong>${escapeHtml(ap.nombres)} ${escapeHtml(ap.apellidos)}</strong>
          <small class="text-muted">Nacimiento: ${escapeHtml(ap.fechaNacimiento || 'No registrada')}</small>
        </div>
      </td>
      <td data-label="Contacto">
        <div class="cell-stack">
          <span>${escapeHtml(ap.correo)}</span>
          <small class="text-muted">${escapeHtml(ap.telefono || 'Sin teléfono')}</small>
        </div>
      </td>
      <td data-label="Ciudad">${escapeHtml(ap.ciudad || 'No especificada')}</td>
      <td data-label="Estado" class="cell-status"><span class="chip ${ap.estado === 'Activo' ? 'chip-active' : 'chip-inactivo'}">${escapeHtml(ap.estado)}</span></td>
      <td data-label="Acciones" class="col-actions">
        <div class="actions-cell">
          <button
            class="btn ${ap.estado === 'Activo' ? 'btn-warning' : 'btn-success-outline'} btn-sm"
            onclick="toggleAprendizEstado('${escapeHtml(String(ap.id))}')"
            title="Cambiar estado del aprendiz"
          >
            ${ap.estado === 'Activo' ? 'Desactivar' : 'Activar'}
          </button>
          <button class="btn btn-secondary btn-sm" onclick="editAprendiz('${escapeHtml(String(ap.id))}')">Editar</button>
          <button class="btn btn-danger btn-sm" onclick="deleteRecord('aprendices', '${escapeHtml(String(ap.id))}')">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterAprendices() {
  const q = (document.getElementById('searchAprendiz')?.value || '').trim().toLowerCase();
  const estado = document.getElementById('filterEstadoAprendiz')?.value || '';
  const filtered = state.aprendices.filter(ap => {
    const matchesQ = !q ||
      String(ap.nombres || '').toLowerCase().includes(q) ||
      String(ap.apellidos || '').toLowerCase().includes(q) ||
      String(ap.documento || '').toLowerCase().includes(q) ||
      String(ap.correo || '').toLowerCase().includes(q) ||
      String(ap.ciudad || '').toLowerCase().includes(q);
    const matchesEstado = !estado || ap.estado === estado;
    return matchesQ && matchesEstado;
  });
  renderAprendices(filtered);
}

function renderInstructores(list = state.instructores) {
  const tbody = document.getElementById('tbodyInstructores');
  if (!tbody) return;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row text-center text-muted">No se encontraron instructores registrados.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(inst => {
    const activo = inst.estado !== false;
    return `
      <tr>
        <td data-label="Documento" class="mono-cell"><strong>${escapeHtml(inst.documento)}</strong></td>
        <td data-label="Instructor" class="cell-primary"><strong>${escapeHtml(inst.nombres)} ${escapeHtml(inst.apellidos)}</strong></td>
        <td data-label="Correo">${escapeHtml(inst.correo)}</td>
        <td data-label="Especialidad"><span class="chip chip-neutral">${escapeHtml(inst.especialidad)}</span></td>
        <td data-label="Estado" class="cell-status"><span class="chip ${activo ? 'chip-active' : 'chip-inactivo'}">${activo ? 'Activo' : 'Inactivo'}</span></td>
        <td data-label="Acciones" class="col-actions">
          <div class="actions-cell">
            <button
              class="btn ${activo ? 'btn-warning' : 'btn-success-outline'} btn-sm"
              onclick="toggleInstructorEstado('${escapeHtml(String(inst.id))}')"
            >
              ${activo ? 'Desactivar' : 'Activar'}
            </button>
            <button class="btn btn-secondary btn-sm" onclick="editInstructor('${escapeHtml(String(inst.id))}')">Editar</button>
            <button class="btn btn-danger btn-sm" onclick="deleteRecord('instructores', '${escapeHtml(String(inst.id))}')">Eliminar</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterInstructores() {
  const q = (document.getElementById('searchInstructor')?.value || '').trim().toLowerCase();
  const filtered = !q
    ? state.instructores
    : state.instructores.filter(i =>
        String(i.documento || '').toLowerCase().includes(q) ||
        String(i.nombres || '').toLowerCase().includes(q) ||
        String(i.apellidos || '').toLowerCase().includes(q) ||
        String(i.correo || '').toLowerCase().includes(q) ||
        String(i.especialidad || '').toLowerCase().includes(q)
      );
  renderInstructores(filtered);
}

function renderCursos(list = state.cursos) {
  const tbody = document.getElementById('tbodyCursos');
  if (!tbody) return;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row text-center text-muted">No se encontraron cursos registrados.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(c => {
    const instructor = state.instructores.find(i => String(i.id) === String(c.instructorId));
    const instNombre = instructor ? `${instructor.nombres} ${instructor.apellidos}` : 'Sin asignar';
    return `
      <tr>
        <td data-label="Curso" class="cell-primary"><strong>${escapeHtml(c.nombre)}</strong></td>
        <td data-label="Descripción">${escapeHtml(c.descripcion || '-')}</td>
        <td data-label="Intensidad" class="mono-cell">${escapeHtml(String(c.horas))} h</td>
        <td data-label="Instructor">${escapeHtml(instNombre)}</td>
        <td data-label="Estado" class="cell-status"><span class="chip ${c.estado === 'Cerrado' ? 'chip-inactivo' : 'chip-neutral'}">${escapeHtml(c.estado || 'Disponible')}</span></td>
        <td data-label="Acciones" class="col-actions">
          <div class="actions-cell">
            <button class="btn btn-secondary btn-sm" onclick="editCurso('${escapeHtml(String(c.id))}')">Editar</button>
            <button class="btn btn-danger btn-sm" onclick="deleteRecord('cursos', '${escapeHtml(String(c.id))}')">Eliminar</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterCursos() {
  const q = (document.getElementById('searchCurso')?.value || '').trim().toLowerCase();
  const filtered = !q
    ? state.cursos
    : state.cursos.filter(c =>
        String(c.nombre || '').toLowerCase().includes(q) ||
        String(c.descripcion || '').toLowerCase().includes(q) ||
        String(c.estado || '').toLowerCase().includes(q)
      );
  renderCursos(filtered);
}

function renderMatriculas() {
  const tbody = document.getElementById('tbodyMatriculas');
  if (!tbody) return;

  if (state.matriculas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row text-center text-muted">No hay matrículas registradas.</td></tr>';
    return;
  }

  tbody.innerHTML = state.matriculas.map(mat => {
    const aprendiz = state.aprendices.find(a => String(a.id) === String(mat.aprendizId));
    const curso = state.cursos.find(c => String(c.id) === String(mat.cursoId));
    const calif = state.calificaciones.find(q => String(q.matriculaId) === String(mat.id));

    const apNombre = aprendiz ? `${aprendiz.nombres} ${aprendiz.apellidos}` : `ID #${mat.aprendizId}`;
    const cursoNombre = curso ? curso.nombre : `ID #${mat.cursoId}`;
    const chipClass =
      mat.estado === 'Matriculado' ? 'chip-matriculado' :
      mat.estado === 'Finalizado' ? 'chip-finalizado' : 'chip-retirado';

    let califHtml = `<button class="btn btn-secondary btn-sm" onclick="openModalCalificacion('${escapeHtml(String(mat.id))}')">+ Calificar</button>`;
    if (calif) {
      const baja = Number(calif.nota) < 3.0;
      califHtml = `
        <div class="grade-cell-trigger cell-stack" onclick="openModalCalificacion('${escapeHtml(String(mat.id))}')">
          <strong class="${baja ? 'grade-low' : 'grade-pass'}">${escapeHtml(String(calif.nota))}</strong>
          <small class="text-muted">${escapeHtml(calif.observacion || '')}</small>
        </div>
      `;
    }

    return `
      <tr>
        <td data-label="Matrícula" class="mono-cell">#${escapeHtml(String(mat.id))}</td>
        <td data-label="Aprendiz" class="cell-primary"><strong>${escapeHtml(apNombre)}</strong></td>
        <td data-label="Curso">${escapeHtml(cursoNombre)}</td>
        <td data-label="Fecha" class="mono-cell">${escapeHtml(mat.fechaMatricula || '-')}</td>
        <td data-label="Estado" class="cell-status"><span class="chip ${chipClass}">${escapeHtml(mat.estado)}</span></td>
        <td data-label="Calificación">${califHtml}</td>
        <td data-label="Acciones" class="col-actions">
          <div class="actions-cell">
            <button class="btn btn-secondary btn-sm" onclick="editMatricula('${escapeHtml(String(mat.id))}')">Editar</button>
            <button class="btn btn-danger btn-sm" onclick="deleteRecord('matriculas', '${escapeHtml(String(mat.id))}')">Eliminar</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderCalificaciones() {
  const tbody = document.getElementById('tbodyCalificaciones');
  if (!tbody) return;

  if (state.calificaciones.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row text-center text-muted">No hay calificaciones registradas.</td></tr>';
    return;
  }

  tbody.innerHTML = state.calificaciones.map(cal => {
    const mat = state.matriculas.find(m => String(m.id) === String(cal.matriculaId));
    let apNombre = 'N/A';
    let curNombre = 'N/A';
    if (mat) {
      const ap = state.aprendices.find(a => String(a.id) === String(mat.aprendizId));
      const cur = state.cursos.find(c => String(c.id) === String(mat.cursoId));
      if (ap) apNombre = `${ap.nombres} ${ap.apellidos}`;
      if (cur) curNombre = cur.nombre;
    }

    const notaBaja = Number(cal.nota) < 3.0;
    return `
      <tr>
        <td data-label="Registro" class="mono-cell">#${escapeHtml(String(cal.id))}</td>
        <td data-label="Aprendiz" class="cell-primary"><strong>${escapeHtml(apNombre)}</strong></td>
        <td data-label="Curso">${escapeHtml(curNombre)}</td>
        <td data-label="Nota">
          <span class="grade-inline" title="Juicio evaluativo SENA Colombia (A: Aprobado / D: No Aprobado)">
            <strong class="${notaBaja ? 'grade-low' : 'grade-pass'}">${escapeHtml(String(cal.nota))}</strong>
            <span class="chip ${notaBaja ? 'chip-inactivo' : 'chip-active'}">${notaBaja ? 'D · No Aprobado' : 'A · Aprobado'}</span>
          </span>
        </td>
        <td data-label="Observación">${escapeHtml(cal.observacion || '-')}</td>
        <td data-label="Fecha" class="mono-cell">${escapeHtml(cal.fecha || '-')}</td>
        <td data-label="Acciones" class="col-actions">
          <div class="actions-cell">
            <button class="btn btn-secondary btn-sm" onclick="openModalCalificacion('${escapeHtml(String(cal.matriculaId))}')">Editar</button>
            <button class="btn btn-danger btn-sm" onclick="deleteRecord('calificaciones', '${escapeHtml(String(cal.id))}')">Eliminar</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function populateSelects() {
  const selectInst = document.getElementById('cursoInstructorId');
  if (selectInst) {
    const prev = selectInst.value;
    selectInst.innerHTML = '<option value="">Seleccione instructor...</option>' +
      state.instructores.map(i => {
        const tag = i.estado === false ? ' [Inactivo]' : '';
        return `<option value="${escapeHtml(String(i.id))}">${escapeHtml(i.nombres)} ${escapeHtml(i.apellidos)} (${escapeHtml(i.especialidad)})${tag}</option>`;
      }).join('');
    if (prev) selectInst.value = prev;
  }

  const selectAp = document.getElementById('matAprendizId');
  if (selectAp) {
    const prev = selectAp.value;
    selectAp.innerHTML = '<option value="">Seleccione aprendiz...</option>' +
      state.aprendices.map(a => {
        const tag = a.estado !== 'Activo' ? ` [${escapeHtml(a.estado)}]` : '';
        return `<option value="${escapeHtml(String(a.id))}">${escapeHtml(a.nombres)} ${escapeHtml(a.apellidos)} - ${escapeHtml(a.documento)}${tag}</option>`;
      }).join('');
    if (prev) selectAp.value = prev;
  }

  const selectCur = document.getElementById('matCursoId');
  if (selectCur) {
    const prev = selectCur.value;
    selectCur.innerHTML = '<option value="">Seleccione curso...</option>' +
      state.cursos.map(c => {
        const tag = c.estado === 'Cerrado' ? ' [Cerrado]' : '';
        return `<option value="${escapeHtml(String(c.id))}">${escapeHtml(c.nombre)}${tag}</option>`;
      }).join('');
    if (prev) selectCur.value = prev;
  }
}

// ==================== VALIDACIÓN INSTANTÁNEA EN LOS 6 FORMULARIOS ====================
const FORM_CONFIGS = {
  formPrograma: {
    collection: 'programas',
    getId: () => document.getElementById('programaId')?.value || '',
    getData: () => ({
      nombre: document.getElementById('programaNombre')?.value.trim() || '',
      codigo: document.getElementById('programaCodigo')?.value.trim() || '',
      nivel: document.getElementById('programaNivel')?.value || '',
      duracion: ValidationService.parseStrictInteger(document.getElementById('programaDuracion')?.value),
      estado: document.getElementById('programaEstado')?.value === 'true'
    }),
    fieldToInput: {
      nombre: 'programaNombre',
      codigo: 'programaCodigo',
      nivel: 'programaNivel',
      duracion: 'programaDuracion',
      estado: 'programaEstado'
    }
  },
  formAprendiz: {
    collection: 'aprendices',
    getId: () => document.getElementById('aprendizId')?.value || '',
    getData: () => ({
      documento: document.getElementById('aprendizDoc')?.value.trim() || '',
      nombres: document.getElementById('aprendizNombres')?.value.trim() || '',
      apellidos: document.getElementById('aprendizApellidos')?.value.trim() || '',
      correo: document.getElementById('aprendizCorreo')?.value.trim() || '',
      telefono: document.getElementById('aprendizTelefono')?.value.trim() || '',
      ciudad: document.getElementById('aprendizCiudad')?.value.trim() || '',
      fechaNacimiento: document.getElementById('aprendizFechaNac')?.value || '',
      estado: document.getElementById('aprendizEstado')?.value || 'Activo'
    }),
    fieldToInput: {
      documento: 'aprendizDoc',
      nombres: 'aprendizNombres',
      apellidos: 'aprendizApellidos',
      correo: 'aprendizCorreo',
      telefono: 'aprendizTelefono',
      ciudad: 'aprendizCiudad',
      fechaNacimiento: 'aprendizFechaNac',
      estado: 'aprendizEstado'
    }
  },
  formInstructor: {
    collection: 'instructores',
    getId: () => document.getElementById('instructorId')?.value || '',
    getData: () => ({
      documento: document.getElementById('instDoc')?.value.trim() || '',
      nombres: document.getElementById('instNombres')?.value.trim() || '',
      apellidos: document.getElementById('instApellidos')?.value.trim() || '',
      correo: document.getElementById('instCorreo')?.value.trim() || '',
      especialidad: document.getElementById('instEspecialidad')?.value.trim() || '',
      estado: document.getElementById('instEstado')?.value !== 'false'
    }),
    fieldToInput: {
      documento: 'instDoc',
      nombres: 'instNombres',
      apellidos: 'instApellidos',
      correo: 'instCorreo',
      especialidad: 'instEspecialidad',
      estado: 'instEstado'
    }
  },
  formCurso: {
    collection: 'cursos',
    getId: () => document.getElementById('cursoId')?.value || '',
    getData: () => ({
      nombre: document.getElementById('cursoNombre')?.value.trim() || '',
      descripcion: document.getElementById('cursoDesc')?.value.trim() || '',
      horas: ValidationService.parseStrictInteger(document.getElementById('cursoHoras')?.value),
      instructorId: ValidationService.parseReferenceId(document.getElementById('cursoInstructorId')?.value),
      estado: document.getElementById('cursoEstado')?.value || 'Disponible'
    }),
    fieldToInput: {
      nombre: 'cursoNombre',
      descripcion: 'cursoDesc',
      horas: 'cursoHoras',
      instructorId: 'cursoInstructorId',
      estado: 'cursoEstado'
    }
  },
  formMatricula: {
    collection: 'matriculas',
    getId: () => document.getElementById('matriculaId')?.value || '',
    getData: () => ({
      aprendizId: ValidationService.parseReferenceId(document.getElementById('matAprendizId')?.value),
      cursoId: ValidationService.parseReferenceId(document.getElementById('matCursoId')?.value),
      fechaMatricula: document.getElementById('matFecha')?.value || '',
      estado: document.getElementById('matEstado')?.value || 'Matriculado'
    }),
    fieldToInput: {
      aprendizId: 'matAprendizId',
      cursoId: 'matCursoId',
      fechaMatricula: 'matFecha',
      estado: 'matEstado'
    },
    linkedInputs: {
      matAprendizId: ['matCursoId'],
      matCursoId: ['matAprendizId']
    }
  },
  formCalificacion: {
    collection: 'calificaciones',
    getId: () => document.getElementById('califId')?.value || '',
    getData: () => ({
      matriculaId: ValidationService.parseReferenceId(document.getElementById('califMatriculaId')?.value),
      nota: ValidationService.parseStrictFloat(document.getElementById('califNota')?.value),
      observacion: document.getElementById('califObservacion')?.value.trim() || '',
      fecha: document.getElementById('califFecha')?.value || ''
    }),
    fieldToInput: {
      nota: 'califNota',
      fecha: 'califFecha',
      observacion: 'califObservacion'
    }
  }
};

function getOrCreateFieldErrorElement(inputEl) {
  const group = inputEl?.closest('.form-group');
  if (!group) return null;
  let errEl = group.querySelector(`.field-error-msg[data-error-for="${inputEl.id}"]`);
  if (!errEl) {
    errEl = document.createElement('small');
    errEl.className = 'field-error-msg';
    errEl.setAttribute('data-error-for', inputEl.id);
    errEl.setAttribute('role', 'alert');
    group.appendChild(errEl);
  }
  return errEl;
}

function setFieldError(inputId, message) {
  const inputEl = document.getElementById(inputId);
  if (!inputEl) return;
  const errEl = getOrCreateFieldErrorElement(inputEl);
  if (message) {
    inputEl.classList.add('input-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.add('visible');
    }
  } else {
    inputEl.classList.remove('input-invalid');
    inputEl.setAttribute('aria-invalid', 'false');
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('visible');
    }
  }
}

function updateAprendizAgeHint(rawValue) {
  const hintEl = document.getElementById('aprendizAgeHint');
  if (!hintEl) return;

  const eligibility = ValidationService.evaluateSenaAgeEligibility(rawValue);
  if (!eligibility || !eligibility.allowed) {
    hintEl.textContent = '';
    hintEl.className = 'field-hint-msg';
    return;
  }

  hintEl.textContent = eligibility.message;
  hintEl.className = `field-hint-msg visible hint-${eligibility.tone}`;
}

function clearFormValidationErrors(formId) {
  const cfg = FORM_CONFIGS[formId];
  if (!cfg) return;
  Object.values(cfg.fieldToInput).forEach(inputId => setFieldError(inputId, null));
  if (formId === 'formAprendiz') {
    updateAprendizAgeHint('');
  }
}

function validateFormFieldElement(formId, inputId, targetState = state, propagateLinks = true) {
  const cfg = FORM_CONFIGS[formId];
  if (!cfg) return null;
  const entry = Object.entries(cfg.fieldToInput).find(([, id]) => id === inputId);
  if (!entry) return null;

  const [fieldName] = entry;
  const data = cfg.getData();
  const error = ValidationService.validateCollectionField(cfg.collection, fieldName, data[fieldName], {
    data,
    currentId: cfg.getId(),
    targetState
  });
  setFieldError(inputId, error);
  if (inputId === 'aprendizFechaNac') {
    updateAprendizAgeHint(error ? '' : data.fechaNacimiento);
  }

  if (propagateLinks && cfg.linkedInputs?.[inputId]) {
    cfg.linkedInputs[inputId].forEach(linkedInputId => {
      const linkedEl = document.getElementById(linkedInputId);
      if (linkedEl && (String(linkedEl.value || '').trim() !== '' || linkedEl.classList.contains('input-invalid'))) {
        validateFormFieldElement(formId, linkedInputId, targetState, false);
      }
    });
  }
  return error;
}

function validateAndDisplayFormErrors(formId, targetState = state) {
  const cfg = FORM_CONFIGS[formId];
  if (!cfg) return null;

  const { error, errorsByField } = ValidationService.validateCollectionRecord(
    cfg.collection,
    cfg.getData(),
    cfg.getId(),
    targetState
  );

  let firstInvalidId = null;
  for (const [fieldName, inputId] of Object.entries(cfg.fieldToInput)) {
    const fieldErr = errorsByField[fieldName] || null;
    setFieldError(inputId, fieldErr);
    if (fieldErr && !firstInvalidId) firstInvalidId = inputId;
  }
  if (firstInvalidId) document.getElementById(firstInvalidId)?.focus();
  return error;
}

function setupInstantFieldValidation() {
  Object.entries(FORM_CONFIGS).forEach(([formId, cfg]) => {
    Object.values(cfg.fieldToInput).forEach(inputId => {
      const el = document.getElementById(inputId);
      if (!el) return;
      const handler = () => validateFormFieldElement(formId, inputId, state, true);
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
      el.addEventListener('blur', handler);
      el.addEventListener('paste', () => setTimeout(handler, 0));
    });
  });
}

// ==================== OPERACIONES CRUD (POST / PUT / PATCH / DELETE) ====================
async function saveCollectionForm(e, { formId, modalId, collection, label }) {
  e.preventDefault();
  const cfg = FORM_CONFIGS[formId];
  const id = cfg.getId();
  const data = cfg.getData();
  const formEl = document.getElementById(formId);
  const submitBtn = formEl?.querySelector('button[type="submit"]');
  const originalLabel = submitBtn?.textContent;

  if (submitBtn?.disabled) return;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Guardando...';
  }

  try {
    const { state: freshState } = await syncStateFromServer();
    const validationError = validateAndDisplayFormErrors(formId, freshState);
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    const res = id
      ? await ApiService.updateRecord(collection, id, data)
      : await ApiService.createRecord(collection, data);

    notifyHttpSuccess(res, `${label} ${id ? 'actualizado' : 'registrado'} correctamente`);
    closeModal(modalId);
    await fetchAllData();
  } catch (err) {
    notifyHttpError(err, `Error al guardar ${label.toLowerCase()}`);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  }
}

const savePrograma = (e) => saveCollectionForm(e, { formId: 'formPrograma', modalId: 'modalPrograma', collection: 'programas', label: 'Programa' });
const saveAprendiz = (e) => saveCollectionForm(e, { formId: 'formAprendiz', modalId: 'modalAprendiz', collection: 'aprendices', label: 'Aprendiz' });
const saveInstructor = (e) => saveCollectionForm(e, { formId: 'formInstructor', modalId: 'modalInstructor', collection: 'instructores', label: 'Instructor' });
const saveCurso = (e) => saveCollectionForm(e, { formId: 'formCurso', modalId: 'modalCurso', collection: 'cursos', label: 'Curso' });
const saveMatricula = (e) => saveCollectionForm(e, { formId: 'formMatricula', modalId: 'modalMatricula', collection: 'matriculas', label: 'Matrícula' });
const saveCalificacion = (e) => saveCollectionForm(e, { formId: 'formCalificacion', modalId: 'modalCalificacion', collection: 'calificaciones', label: 'Calificación' });

async function toggleAprendizEstado(id) {
  const aprendiz = state.aprendices.find(a => String(a.id) === String(id));
  if (!aprendiz) return;
  const nextEstado = aprendiz.estado === 'Activo' ? 'Inactivo' : 'Activo';
  try {
    const res = await ApiService.patchRecord('aprendices', id, { estado: nextEstado });
    notifyHttpSuccess(res, `${aprendiz.nombres} ${aprendiz.apellidos} ahora está ${nextEstado}`);
    await fetchAllData();
  } catch (err) {
    notifyHttpError(err, 'Error al actualizar estado del aprendiz');
  }
}

async function toggleInstructorEstado(id) {
  const inst = state.instructores.find(i => String(i.id) === String(id));
  if (!inst) return;
  const nextEstado = inst.estado === false;
  try {
    const res = await ApiService.patchRecord('instructores', id, { estado: nextEstado });
    notifyHttpSuccess(res, `${inst.nombres} ${inst.apellidos} ahora está ${nextEstado ? 'Activo' : 'Inactivo'}`);
    await fetchAllData();
  } catch (err) {
    notifyHttpError(err, 'Error al actualizar estado del instructor');
  }
}

function editPrograma(id) {
  const item = state.programas.find(p => String(p.id) === String(id));
  if (!item) return;
  document.getElementById('modalProgramaTitle').textContent = 'Editar programa';
  document.getElementById('programaId').value = item.id;
  document.getElementById('programaNombre').value = item.nombre || '';
  document.getElementById('programaCodigo').value = item.codigo || '';
  document.getElementById('programaNivel').value = item.nivel || 'Tecnólogo';
  document.getElementById('programaDuracion').value = item.duracion ?? 24;
  document.getElementById('programaEstado').value = item.estado ? 'true' : 'false';
  openModal('modalPrograma');
}

function editAprendiz(id) {
  const item = state.aprendices.find(a => String(a.id) === String(id));
  if (!item) return;
  document.getElementById('modalAprendizTitle').textContent = 'Editar aprendiz';
  document.getElementById('aprendizId').value = item.id;
  document.getElementById('aprendizDoc').value = item.documento || '';
  document.getElementById('aprendizNombres').value = item.nombres || '';
  document.getElementById('aprendizApellidos').value = item.apellidos || '';
  document.getElementById('aprendizCorreo').value = item.correo || '';
  document.getElementById('aprendizTelefono').value = item.telefono || '';
  document.getElementById('aprendizCiudad').value = item.ciudad || '';
  document.getElementById('aprendizFechaNac').value = item.fechaNacimiento || '';
  document.getElementById('aprendizEstado').value = item.estado || 'Activo';
  openModal('modalAprendiz');
  updateAprendizAgeHint(item.fechaNacimiento || '');
}

function editInstructor(id) {
  const item = state.instructores.find(i => String(i.id) === String(id));
  if (!item) return;
  document.getElementById('modalInstructorTitle').textContent = 'Editar instructor';
  document.getElementById('instructorId').value = item.id;
  document.getElementById('instDoc').value = item.documento || '';
  document.getElementById('instNombres').value = item.nombres || '';
  document.getElementById('instApellidos').value = item.apellidos || '';
  document.getElementById('instCorreo').value = item.correo || '';
  document.getElementById('instEspecialidad').value = item.especialidad || '';
  document.getElementById('instEstado').value = item.estado === false ? 'false' : 'true';
  openModal('modalInstructor');
}

function editCurso(id) {
  const item = state.cursos.find(c => String(c.id) === String(id));
  if (!item) return;
  document.getElementById('modalCursoTitle').textContent = 'Editar curso';
  document.getElementById('cursoId').value = item.id;
  document.getElementById('cursoNombre').value = item.nombre || '';
  document.getElementById('cursoDesc').value = item.descripcion || '';
  document.getElementById('cursoHoras').value = item.horas ?? 40;
  document.getElementById('cursoInstructorId').value = item.instructorId ?? '';
  document.getElementById('cursoEstado').value = item.estado || 'Disponible';
  openModal('modalCurso');
}

function editMatricula(id) {
  const item = state.matriculas.find(m => String(m.id) === String(id));
  if (!item) return;
  document.getElementById('modalMatriculaTitle').textContent = 'Editar matrícula';
  document.getElementById('matriculaId').value = item.id;
  document.getElementById('matAprendizId').value = item.aprendizId ?? '';
  document.getElementById('matCursoId').value = item.cursoId ?? '';
  document.getElementById('matFecha').value = item.fechaMatricula || ValidationService.getTodayIsoLocal();
  document.getElementById('matEstado').value = item.estado || 'Matriculado';
  openModal('modalMatricula');
}

function openModalCalificacion(matriculaId) {
  const mat = state.matriculas.find(m => String(m.id) === String(matriculaId));
  const ap = mat ? state.aprendices.find(a => String(a.id) === String(mat.aprendizId)) : null;
  const cur = mat ? state.cursos.find(c => String(c.id) === String(mat.cursoId)) : null;
  const apNombre = ap ? `${ap.nombres} ${ap.apellidos}` : `Aprendiz #${mat?.aprendizId ?? '?'}`;
  const curNombre = cur ? cur.nombre : `Curso #${mat?.cursoId ?? '?'}`;

  document.getElementById('califMatriculaId').value = matriculaId;
  document.getElementById('califInfoDesc').textContent = `Matrícula #${matriculaId} · Aprendiz: ${apNombre} · Curso: ${curNombre}`;

  const existing = state.calificaciones.find(q => String(q.matriculaId) === String(matriculaId));
  if (existing) {
    document.getElementById('califId').value = existing.id;
    document.getElementById('califNota').value = existing.nota;
    document.getElementById('califFecha').value = existing.fecha || ValidationService.getTodayIsoLocal();
    document.getElementById('califObservacion').value = existing.observacion || '';
    document.getElementById('modalCalifTitle').textContent = 'Modificar calificación';
  } else {
    document.getElementById('califId').value = '';
    document.getElementById('califNota').value = '';
    document.getElementById('califFecha').value = ValidationService.getTodayIsoLocal();
    document.getElementById('califObservacion').value = '';
    document.getElementById('modalCalifTitle').textContent = 'Asignar calificación';
  }
  openModal('modalCalificacion');
}

async function deleteRecord(resource, id) {
  try {
    const { state: freshState } = await syncStateFromServer();
    const integrityError = ValidationService.checkReferentialIntegrityBeforeDelete(resource, id, freshState);
    if (integrityError) {
      showToast(integrityError, 'warning');
      return;
    }

    if (!confirm(`¿Deseas eliminar el registro #${id} de ${resource}?`)) {
      return;
    }

    const res = await ApiService.deleteRecord(resource, id);
    notifyHttpSuccess(res, `Registro #${id} eliminado de ${resource}`);
    await fetchAllData();
  } catch (err) {
    notifyHttpError(err, 'Error al eliminar registro');
  }
}

async function runNotFoundTest() {
  const endpointInexistente = '/aprendices/id-inexistente-404';
  const displayEl = document.getElementById('jsonViewerDisplay');

  try {
    await ApiService.testNotFound(endpointInexistente);
    showToast('200 OK — El recurso de prueba existía inesperadamente', 'info');
  } catch (err) {
    const httpLabel = err.status ? ApiService.formatHttpLabel(err.status, err.statusText) : 'Error de red';
    showToast(
      `${httpLabel} — Prueba controlada capturada (${endpointInexistente}). La aplicación sigue operativa.`,
      err.status === 404 ? 'warning' : 'error'
    );

    if (displayEl) {
      const diagnosticPayload = {
        pruebaControlada: 'Simulación 404 Not Found',
        endpointConsultado: endpointInexistente,
        codigoHttp: err.status || 0,
        estadoHttp: err.statusText || 'Error',
        respuestaServidor: err.payload || { error: 'Not Found' }
      };
      lastViewedData = diagnosticPayload;
      displayEl.innerHTML = syntaxHighlightJson(diagnosticPayload);
    }
  }
}

// ==================== MODALES Y NOTIFICACIONES ====================
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const form = modal.querySelector('form');
  if (form?.id) clearFormValidationErrors(form.id);
  if (modalId === 'modalMatricula') {
    const matFecha = document.getElementById('matFecha');
    if (matFecha && !matFecha.value) matFecha.value = ValidationService.getTodayIsoLocal();
  }
  modal.classList.add('open');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('open');

  const form = modal.querySelector('form');
  if (form) {
    form.reset();
    form.querySelectorAll('input[type="hidden"]').forEach(el => { el.value = ''; });
    if (form.id) clearFormValidationErrors(form.id);
  }

  const defaultTitles = {
    modalPrograma: 'Nuevo programa',
    modalAprendiz: 'Registrar nuevo aprendiz',
    modalInstructor: 'Nuevo instructor',
    modalCurso: 'Nuevo curso',
    modalMatricula: 'Registrar matrícula',
    modalCalificacion: 'Asignar calificación'
  };
  const titleEl = modal.querySelector('.modal-header h3');
  if (titleEl && defaultTitles[modalId]) titleEl.textContent = defaultTitles[modalId];
}

window.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    closeModal(e.target.id);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
  }
});

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 0.2s, transform 0.2s';
    setTimeout(() => toast.remove(), 220);
  }, 3800);
}

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
