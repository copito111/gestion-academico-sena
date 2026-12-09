// Capa de Servicio (API / Comunicación HTTP RESTful mediante Fetch API con async/await)
// Conecta la Capa de Cliente (front-end) con la Capa de Backend local (json-server en :3000)

function resolveApiBase(win = typeof window !== 'undefined' ? window : null) {
  if (win) {
    if (win.API_BASE_URL) {
      return String(win.API_BASE_URL).replace(/\/+$/, '');
    }
    const loc = win.location;
    if (loc && (loc.protocol === 'http:' || loc.protocol === 'https:')) {
      const isLocalHost = loc.hostname === 'localhost' || loc.hostname === '127.0.0.1';
      if (!isLocalHost || loc.port === '3000') {
        return loc.origin;
      }
    }
  }
  return 'http://localhost:3000';
}

const API_BASE = resolveApiBase();

const HTTP_STATUS_TEXT = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error'
};

class ApiError extends Error {
  constructor(message, { status = 0, statusText = '', method = 'GET', endpoint = '', payload = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.method = method;
    this.endpoint = endpoint;
    this.payload = payload;
  }
}

function resolveStatusText(status, rawStatusText) {
  if (rawStatusText && rawStatusText.trim()) {
    return rawStatusText.trim();
  }
  return HTTP_STATUS_TEXT[status] || '';
}

function formatHttpLabel(status, statusText = '') {
  const label = resolveStatusText(status, statusText);
  return label ? `${status} ${label}` : `${status}`;
}

async function parseResponseBody(res) {
  const rawText = await res.text();
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return rawText;
  }
}

function extractErrorDetail(body, statusText) {
  if (body && typeof body === 'object') {
    if (typeof body.message === 'string' && body.message.trim()) return body.message.trim();
    if (typeof body.error === 'string' && body.error.trim()) return body.error.trim();
  }
  if (typeof body === 'string' && body.trim()) {
    return body.trim();
  }
  return statusText || 'Error HTTP';
}

function createApiClient(baseUrl = API_BASE, fetchImpl = typeof fetch === 'function' ? fetch : null) {
  const cleanBase = String(baseUrl).replace(/\/+$/, '');

  async function request(endpoint, method = 'GET', data = null) {
    if (typeof fetchImpl !== 'function') {
      throw new ApiError('Fetch API no está disponible en este entorno.', {
        status: 0,
        statusText: 'Environment Error',
        method,
        endpoint
      });
    }

    const options = {
      method,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache'
      }
    };

    if (data !== null && method !== 'GET' && method !== 'HEAD') {
      options.body = JSON.stringify(data);
    }

    let res;
    try {
      res = await fetchImpl(`${cleanBase}${endpoint}`, options);
    } catch (networkErr) {
      throw new ApiError(`No se pudo conectar con el servidor local (${cleanBase})`, {
        status: 0,
        statusText: 'Network Error',
        method,
        endpoint,
        payload: networkErr.message
      });
    }

    const statusText = resolveStatusText(res.status, res.statusText);
    const body = await parseResponseBody(res);

    if (!res.ok) {
      const detail = extractErrorDetail(body, statusText);
      throw new ApiError(`${formatHttpLabel(res.status, statusText)}: ${detail}`, {
        status: res.status,
        statusText,
        method,
        endpoint,
        payload: body
      });
    }

    return {
      ok: true,
      status: res.status,
      statusText,
      data: body
    };
  }

  return {
    baseUrl: cleanBase,
    formatHttpLabel,
    request,

    async fetchAllCollections() {
      const [
        programas,
        aprendices,
        instructores,
        cursos,
        matriculas,
        calificaciones
      ] = await Promise.all([
        request('/programas', 'GET'),
        request('/aprendices', 'GET'),
        request('/instructores', 'GET'),
        request('/cursos', 'GET'),
        request('/matriculas', 'GET'),
        request('/calificaciones', 'GET')
      ]);

      return {
        ok: true,
        status: programas.status,
        statusText: programas.statusText,
        data: {
          programas: Array.isArray(programas.data) ? programas.data : [],
          aprendices: Array.isArray(aprendices.data) ? aprendices.data : [],
          instructores: Array.isArray(instructores.data) ? instructores.data : [],
          cursos: Array.isArray(cursos.data) ? cursos.data : [],
          matriculas: Array.isArray(matriculas.data) ? matriculas.data : [],
          calificaciones: Array.isArray(calificaciones.data) ? calificaciones.data : []
        }
      };
    },

    getCollection(resource, query = '') {
      const cleanResource = String(resource).replace(/^\/+/, '');
      const suffix = query ? (query.startsWith('?') ? query : `?${query}`) : '';
      return request(`/${cleanResource}${suffix}`, 'GET');
    },

    getById(resource, id) {
      const cleanResource = String(resource).replace(/^\/+/, '');
      return request(`/${cleanResource}/${encodeURIComponent(id)}`, 'GET');
    },

    createRecord(resource, data) {
      const cleanResource = String(resource).replace(/^\/+/, '');
      return request(`/${cleanResource}`, 'POST', data);
    },

    updateRecord(resource, id, data) {
      const cleanResource = String(resource).replace(/^\/+/, '');
      return request(`/${cleanResource}/${encodeURIComponent(id)}`, 'PUT', data);
    },

    patchRecord(resource, id, data) {
      const cleanResource = String(resource).replace(/^\/+/, '');
      return request(`/${cleanResource}/${encodeURIComponent(id)}`, 'PATCH', data);
    },

    deleteRecord(resource, id) {
      const cleanResource = String(resource).replace(/^\/+/, '');
      return request(`/${cleanResource}/${encodeURIComponent(id)}`, 'DELETE');
    },

    testNotFound(endpoint = '/aprendices/id-inexistente-404') {
      const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      return request(normalized, 'GET');
    }
  };
}

const ApiService = createApiClient();

if (typeof window !== 'undefined') {
  window.ApiService = ApiService;
  window.ApiError = ApiError;
  window.createApiClient = createApiClient;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ApiService, ApiError, createApiClient, formatHttpLabel, resolveApiBase };
}
