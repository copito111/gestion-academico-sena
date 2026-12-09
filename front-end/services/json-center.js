// Módulo Centro JSON (Inspeccionar, Consultar, Descargar y Alimentar db.json con Rollback Compensatorio)

let lastViewedData = null;

function escapeJsonHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function syntaxHighlightJson(json) {
  let formatted = typeof json === 'string' ? json : JSON.stringify(json, null, 2);
  formatted = escapeJsonHtml(formatted);
  return formatted.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'json-key' : 'json-string';
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

function getFullSnapshotFromState() {
  return {
    programas: state.programas,
    aprendices: state.aprendices,
    instructores: state.instructores,
    cursos: state.cursos,
    matriculas: state.matriculas,
    calificaciones: state.calificaciones
  };
}

function getJsonTemplates() {
  const today = ValidationService.getTodayIsoLocal();
  return {
    programas: {
      target: 'programas',
      data: [
        {
          nombre: 'Inteligencia Artificial y Ciencia de Datos',
          codigo: 'IACD-228106',
          nivel: 'Tecnólogo',
          duracion: 24,
          estado: true
        }
      ]
    },
    aprendices: {
      target: 'aprendices',
      data: [
        {
          documento: '1004567890',
          nombres: 'Sofía',
          apellidos: 'Castro Vargas',
          correo: 'sofia.castro@sena.edu.co',
          telefono: '3157778899',
          fechaNacimiento: '2004-03-22',
          ciudad: 'Neiva',
          estado: 'Activo'
        }
      ]
    },
    instructores: {
      target: 'instructores',
      data: [
        {
          documento: '55123456',
          nombres: 'Diana Patricia',
          apellidos: 'Mendoza Cruz',
          correo: 'diana.mendoza@sena.edu.co',
          especialidad: 'Arquitectura de Software',
          estado: true
        }
      ]
    },
    cursos: {
      target: 'cursos',
      data: [
        {
          nombre: 'Desarrollo con Node.js y APIs REST',
          descripcion: 'Diseño de servicios HTTP y arquitectura en capas con JSON',
          horas: 48,
          instructorId: 1,
          estado: 'Disponible'
        }
      ]
    },
    matriculas: {
      target: 'matriculas',
      data: [
        {
          aprendizId: 2,
          cursoId: 2,
          fechaMatricula: today,
          estado: 'Matriculado'
        }
      ]
    },
    calificaciones: {
      target: 'calificaciones',
      data: [
        {
          matriculaId: 1,
          nota: 4.8,
          observacion: 'Excelente rendimiento y entrega puntual',
          fecha: today
        }
      ]
    }
  };
}

function startClock() {
  function updateTime() {
    const el = document.getElementById('clockUpdated');
    if (el) {
      const now = new Date();
      el.textContent = `Actualizado ${now.toTimeString().split(' ')[0]}`;
    }
  }
  updateTime();
  setInterval(updateTime, 1000);
}

function reloadJsonCenter() {
  fetchAllData({ showHttpToast: true });
}

async function fetchViewerData(showHttpToast = false) {
  const endpointEl = document.getElementById('viewerEndpoint');
  const filterEl = document.getElementById('viewerFilter');
  const displayEl = document.getElementById('jsonViewerDisplay');
  if (!endpointEl || !displayEl) return;

  const endpoint = endpointEl.value;
  const filter = filterEl ? filterEl.value.trim() : '';

  try {
    let data;
    if (endpoint === 'all') {
      data = getFullSnapshotFromState();
      if (showHttpToast && state.serverOnline) {
        showToast('200 OK — Vista completa de db.json actualizada', 'success');
      }
    } else {
      const result = await ApiService.getCollection(endpoint, filter);
      data = result.data;
      if (showHttpToast) {
        notifyHttpSuccess(result, `Consulta GET /${endpoint} completada`);
      }
    }

    lastViewedData = data;
    displayEl.innerHTML = syntaxHighlightJson(data);
  } catch (err) {
    const httpLabel = err.status ? ApiService.formatHttpLabel(err.status, err.statusText) : 'Error';
    displayEl.textContent = `// ${httpLabel} al consultar /${endpoint}: ${err.message}`;
    notifyHttpError(err, `Error al consultar /${endpoint}`);
  }
}

function copyViewerJson() {
  if (!lastViewedData) {
    showToast('No hay datos para copiar', 'error');
    return;
  }
  const text = JSON.stringify(lastViewedData, null, 2);
  navigator.clipboard.writeText(text)
    .then(() => showToast('JSON copiado al portapapeles', 'success'))
    .catch(() => showToast('No se pudo copiar al portapapeles', 'error'));
}

function triggerDownload(data, filename) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  showToast(`Descargando ${filename}`, 'info');
}

function downloadViewerJson() {
  if (!lastViewedData) return;
  const endpoint = document.getElementById('viewerEndpoint')?.value || 'all';
  const filename = endpoint === 'all' ? 'db.json' : `${endpoint}.json`;
  triggerDownload(lastViewedData, filename);
}

function downloadCurrentJson() {
  triggerDownload(getFullSnapshotFromState(), 'db.json');
}

function loadDbIntoEditor() {
  const target = document.getElementById('feedTarget')?.value || 'root';
  const data = target === 'root' ? getFullSnapshotFromState() : (state[target] || []);
  const editor = document.getElementById('jsonEditor');
  if (editor) {
    editor.value = JSON.stringify(data, null, 2);
  }
  showToast(`Datos de "${target}" cargados al editor`, 'success');
}

function formatEditorJson() {
  const editor = document.getElementById('jsonEditor');
  if (!editor || !editor.value.trim()) return;
  try {
    const parsed = JSON.parse(editor.value);
    editor.value = JSON.stringify(parsed, null, 2);
    showToast('JSON formateado correctamente', 'success');
  } catch (err) {
    showToast(`Error de sintaxis JSON: ${err.message}`, 'error');
  }
}

function clearEditorJson() {
  const editor = document.getElementById('jsonEditor');
  if (editor) editor.value = '';
}

function handleFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const editor = document.getElementById('jsonEditor');
      if (editor) editor.value = JSON.stringify(parsed, null, 2);
      showToast(`Archivo "${file.name}" cargado en el editor`, 'success');
    } catch (err) {
      showToast(`El archivo no contiene un JSON válido: ${err.message}`, 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function loadTemplate(type, { silent = false } = {}) {
  const tpl = getJsonTemplates()[type];
  if (!tpl) return;
  const targetSelect = document.getElementById('feedTarget');
  if (targetSelect) targetSelect.value = tpl.target;

  const payload = { [tpl.target]: tpl.data };
  const editor = document.getElementById('jsonEditor');
  if (editor) editor.value = JSON.stringify(payload, null, 2);
  if (!silent) {
    showToast(`Plantilla de ${type} cargada`, 'info');
  }
}

function initDefaultEditorTemplate() {
  const editor = document.getElementById('jsonEditor');
  if (editor && !editor.value.trim()) {
    loadTemplate('aprendices', { silent: true });
  }
}

async function rollbackCreatedRecords(createdRecords, apiClient = ApiService) {
  const reverted = [];
  const failedRollback = [];

  for (const record of [...createdRecords].reverse()) {
    try {
      await apiClient.deleteRecord(record.collection, record.id);
      reverted.push(record);
    } catch (rollbackErr) {
      failedRollback.push({
        ...record,
        rollbackError: rollbackErr.message
      });
    }
  }

  return { reverted, failedRollback };
}

async function submitFeedJson() {
  const editor = document.getElementById('jsonEditor');
  if (!editor || !editor.value.trim()) {
    showToast('El editor JSON está vacío', 'error');
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(editor.value);
  } catch (err) {
    showToast(`JSON inválido: ${err.message}`, 'error');
    return;
  }

  const target = document.getElementById('feedTarget')?.value || 'root';
  const built = ValidationService.buildImportOperations(parsed, target);
  if (built.error) {
    showToast(built.error, 'error');
    return;
  }

  const createdRecords = [];
  const idMap = Object.fromEntries(ValidationService.VALID_COLLECTIONS.map(col => [col, new Map()]));
  let currentIndex = 0;

  try {
    const { state: freshState } = await syncStateFromServer();
    const batchError = ValidationService.validateImportBatch(built.operations, freshState);
    if (batchError) {
      showToast(`Validación masiva: ${batchError}`, 'error');
      return;
    }

    let lastResult = null;
    for (currentIndex = 0; currentIndex < built.operations.length; currentIndex++) {
      const op = built.operations[currentIndex];
      const payload = ValidationService.remapOperationForeignKeys(op.collection, op.item, idMap);
      delete payload.id;

      lastResult = await ApiService.createRecord(op.collection, payload);
      const assignedId = lastResult?.data?.id;
      createdRecords.push({
        collection: op.collection,
        id: assignedId,
        sourceId: op.sourceId
      });

      if (op.sourceId !== null && assignedId !== undefined) {
        idMap[op.collection].set(String(op.sourceId), assignedId);
      }
    }

    notifyHttpSuccess(lastResult, `Se alimentaron ${built.operations.length} registro(s) en db.json`);
    await fetchAllData();
  } catch (err) {
    const failedOp = built.operations[currentIndex];
    if (createdRecords.length > 0) {
      const { reverted, failedRollback } = await rollbackCreatedRecords(createdRecords);
      const displayEl = document.getElementById('jsonViewerDisplay');
      const report = {
        estado: failedRollback.length === 0 ? 'ROLLED_BACK' : 'PARTIAL_FAILURE',
        totalLote: built.operations.length,
        falloEnRegistro: currentIndex + 1,
        coleccionFallida: failedOp?.collection || 'desconocida',
        error: err.message,
        revertidos: reverted.length,
        pendientesDeLimpiar: failedRollback
      };
      state.lastImportReport = report;
      if (displayEl) {
        lastViewedData = report;
        displayEl.innerHTML = syntaxHighlightJson(report);
      }

      if (failedRollback.length === 0) {
        showToast(
          `Fallo en registro #${currentIndex + 1} (${failedOp?.collection}): ${err.message}. Rollback completado (${reverted.length} revertido(s)).`,
          'error'
        );
      } else {
        showToast(
          `Importación parcial fallida: ${reverted.length} revertido(s), ${failedRollback.length} pendiente(s) por error de rollback.`,
          'error'
        );
      }
      await fetchAllData().catch(() => {});
      return;
    }

    notifyHttpError(err, 'Error al alimentar el servidor JSON');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rollbackCreatedRecords, syntaxHighlightJson };
}
