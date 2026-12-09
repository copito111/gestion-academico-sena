// Capa de Reglas de Negocio y Validaciones (esquema, formatos, duplicados, integridad referencial y lotes JSON)
// Reúne todas las validaciones del sistema Gestión Académica por capas aplicadas a las 6 colecciones JSON

const VALID_COLLECTIONS = [
  'programas',
  'aprendices',
  'instructores',
  'cursos',
  'matriculas',
  'calificaciones'
];

// Orden topológico de dependencias para importación masiva desde el Centro JSON
const IMPORT_ORDER = [
  'programas',
  'instructores',
  'aprendices',
  'cursos',
  'matriculas',
  'calificaciones'
];

const COLLECTION_SCHEMAS = {
  programas: {
    allowedFields: ['id', 'nombre', 'codigo', 'nivel', 'duracion', 'estado'],
    requiredFields: ['nombre', 'codigo', 'nivel', 'duracion', 'estado'],
    stringFields: ['nombre', 'codigo', 'nivel'],
    integerFields: ['duracion'],
    booleanFields: ['estado'],
    enumFields: { nivel: ['Tecnólogo', 'Técnico', 'Especialización', 'Curso Corto'] }
  },
  aprendices: {
    allowedFields: ['id', 'documento', 'nombres', 'apellidos', 'correo', 'telefono', 'fechaNacimiento', 'ciudad', 'estado'],
    requiredFields: ['documento', 'nombres', 'apellidos', 'correo', 'telefono', 'fechaNacimiento', 'ciudad', 'estado'],
    stringFields: ['documento', 'nombres', 'apellidos', 'correo', 'telefono', 'fechaNacimiento', 'ciudad', 'estado'],
    dateFields: ['fechaNacimiento'],
    enumFields: { estado: ['Activo', 'Inactivo'] }
  },
  instructores: {
    allowedFields: ['id', 'documento', 'nombres', 'apellidos', 'correo', 'especialidad', 'estado'],
    requiredFields: ['documento', 'nombres', 'apellidos', 'correo', 'especialidad', 'estado'],
    stringFields: ['documento', 'nombres', 'apellidos', 'correo', 'especialidad'],
    booleanFields: ['estado']
  },
  cursos: {
    allowedFields: ['id', 'nombre', 'descripcion', 'horas', 'instructorId', 'estado'],
    requiredFields: ['nombre', 'descripcion', 'horas', 'instructorId', 'estado'],
    stringFields: ['nombre', 'descripcion', 'estado'],
    integerFields: ['horas'],
    idRefFields: ['instructorId'],
    enumFields: { estado: ['Disponible', 'En Curso', 'Cerrado'] }
  },
  matriculas: {
    allowedFields: ['id', 'aprendizId', 'cursoId', 'fechaMatricula', 'estado'],
    requiredFields: ['aprendizId', 'cursoId', 'fechaMatricula', 'estado'],
    stringFields: ['fechaMatricula', 'estado'],
    dateFields: ['fechaMatricula'],
    idRefFields: ['aprendizId', 'cursoId'],
    enumFields: { estado: ['Matriculado', 'Finalizado', 'Retirado'] }
  },
  calificaciones: {
    allowedFields: ['id', 'matriculaId', 'nota', 'observacion', 'fecha'],
    requiredFields: ['matriculaId', 'nota', 'observacion', 'fecha'],
    stringFields: ['observacion', 'fecha'],
    numberFields: ['nota'],
    dateFields: ['fecha'],
    idRefFields: ['matriculaId']
  }
};

const VALIDATION_RULES = {
  documento: { min: 3, max: 11, pattern: /^\d{3,11}$/ },
  nombrePersona: { min: 2, max: 80, pattern: /^[\p{L}]+(?:[ '\-][\p{L}]+)*$/u },
  correo: { max: 120, pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/ },
  telefono: { minDigits: 7, maxDigits: 15, pattern: /^\d{7,15}$/ },
  ciudad: { min: 2, max: 80, pattern: /^[\p{L}]+(?:[ '\-.][\p{L}]+)*$/u },
  especialidad: { min: 3, max: 80, minLetters: 2, pattern: /^[\p{L}0-9 .,#+&/\-()]+$/u },
  nombrePrograma: { min: 3, max: 120, minLetters: 2, pattern: /^[\p{L}0-9 .,#+&/\-():]+$/u },
  nombreCurso: { min: 3, max: 100, minLetters: 2, pattern: /^[\p{L}0-9 .,#+&/\-():]+$/u },
  codigoPrograma: { min: 2, max: 20, pattern: /^[A-Za-z0-9-]+$/ },
  descripcionMax: 300,
  duracionMeses: { min: 1, max: 120 },
  horasCurso: { min: 1, max: 1000 },
  nota: { min: 0, max: 5 },
  minBirthDate: '1920-01-01',
  minAgeYears: 10,
  minExceptionalAgeYears: 10,
  minVirtualAgeYears: 14,
  minPresencialAgeYears: 16,
  adultAgeYears: 18,
  maxAgeYears: 100,
  minAcademicDate: '2000-01-01'
};

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getTodayIsoLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function calculateAgeFromIso(birthIso, referenceIso = getTodayIsoLocal()) {
  const [by, bm, bd] = birthIso.split('-').map(Number);
  const [ry, rm, rd] = referenceIso.split('-').map(Number);
  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) {
    age -= 1;
  }
  return age;
}

function hasAlphanumeric(value) {
  return /[\p{L}\p{N}]/u.test(String(value || ''));
}

function countLetters(value) {
  const matches = String(value || '').match(/\p{L}/gu);
  return matches ? matches.length : 0;
}

function hasExcessiveRepeats(value, limit = 4) {
  return new RegExp(`(.)\\1{${limit - 1},}`, 'u').test(String(value || ''));
}

function normalizeKey(value) {
  return String(value ?? '').trim().toLowerCase();
}

function parseStrictInteger(raw) {
  const trimmed = String(raw ?? '').trim();
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : NaN;
}

function parseStrictFloat(raw) {
  const trimmed = String(raw ?? '').trim();
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) : NaN;
}

function parseReferenceId(rawId) {
  if (rawId === null || rawId === undefined) return null;
  const trimmed = String(rawId).trim();
  if (!trimmed) return null;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function validatePersonName(rawValue, label) {
  const value = String(rawValue ?? '').trim();
  if (!value) return `El campo ${label} es obligatorio.`;
  if (value.length < VALIDATION_RULES.nombrePersona.min || value.length > VALIDATION_RULES.nombrePersona.max) {
    return `${label} debe tener entre ${VALIDATION_RULES.nombrePersona.min} y ${VALIDATION_RULES.nombrePersona.max} caracteres.`;
  }
  if (/\d/.test(value)) {
    return `${label} no puede contener números.`;
  }
  if (!hasAlphanumeric(value) || !VALIDATION_RULES.nombrePersona.pattern.test(value)) {
    return `${label} solo puede contener letras y espacios válidos (sin símbolos sueltos).`;
  }
  if (hasExcessiveRepeats(value.replace(/\s+/g, ''), 4)) {
    return `${label} contiene caracteres repetidos incoherentes.`;
  }
  return null;
}

function validateDocumentValue(rawValue, items, currentId, entityLabel) {
  const value = String(rawValue ?? '').trim();
  if (!value) return `El documento del ${entityLabel} es obligatorio.`;
  if (/\D/.test(value)) {
    return 'El documento solo admite dígitos numéricos (sin letras, espacios ni símbolos).';
  }
  if (value.length < VALIDATION_RULES.documento.min || value.length > VALIDATION_RULES.documento.max) {
    return `El documento debe tener entre ${VALIDATION_RULES.documento.min} y ${VALIDATION_RULES.documento.max} dígitos.`;
  }
  if (/^(\d)\1+$/.test(value)) {
    return 'El documento no puede ser una secuencia idéntica de dígitos.';
  }
  const duplicate = (items || []).find(
    item => String(item.documento ?? '').trim() === value && String(item.id) !== String(currentId)
  );
  if (duplicate) {
    return `Documento duplicado: ya existe un ${entityLabel} con el documento ${value}.`;
  }
  return null;
}

function validateEmailValue(rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return 'El correo electrónico es obligatorio.';
  if (value.length > VALIDATION_RULES.correo.max) {
    return `El correo no puede superar ${VALIDATION_RULES.correo.max} caracteres.`;
  }
  if (value.includes('..') || !VALIDATION_RULES.correo.pattern.test(value)) {
    return 'Ingresa un correo electrónico válido (ej: nombre@dominio.com).';
  }
  return null;
}

function validatePhoneValue(rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return 'El teléfono es obligatorio.';
  if (/\D/.test(value)) {
    return 'El teléfono solo admite dígitos numéricos (sin letras, espacios ni símbolos).';
  }
  if (value.length < VALIDATION_RULES.telefono.minDigits || value.length > VALIDATION_RULES.telefono.maxDigits) {
    return `El teléfono debe tener entre ${VALIDATION_RULES.telefono.minDigits} y ${VALIDATION_RULES.telefono.maxDigits} dígitos.`;
  }
  if (/^(\d)\1+$/.test(value)) {
    return 'El teléfono no puede tener todos sus dígitos iguales.';
  }
  return null;
}

function validateCityValue(rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return 'La ciudad es obligatoria.';
  if (value.length < VALIDATION_RULES.ciudad.min || value.length > VALIDATION_RULES.ciudad.max) {
    return `La ciudad debe tener entre ${VALIDATION_RULES.ciudad.min} y ${VALIDATION_RULES.ciudad.max} caracteres.`;
  }
  if (/\d/.test(value)) {
    return 'La ciudad no puede contener números.';
  }
  if (!VALIDATION_RULES.ciudad.pattern.test(value) || hasExcessiveRepeats(value, 4)) {
    return 'Ingresa una ciudad válida (solo letras, sin símbolos repetidos).';
  }
  return null;
}

function evaluateSenaAgeEligibility(rawValue, referenceIso = getTodayIsoLocal()) {
  const value = String(rawValue ?? '').trim();
  if (!value || !isValidIsoDate(value) || value >= referenceIso) {
    return null;
  }

  const age = calculateAgeFromIso(value, referenceIso);

  if (age < VALIDATION_RULES.minExceptionalAgeYears) {
    return {
      allowed: false,
      age,
      category: 'no_admitido',
      tone: 'error',
      message: `Edad no admitida (${age} años): el SENA Colombia admite desde ${VALIDATION_RULES.minVirtualAgeYears} años (virtual/Articulación con la Media), ${VALIDATION_RULES.minPresencialAgeYears} años (titulada presencial) y excepcionalmente desde ${VALIDATION_RULES.minExceptionalAgeYears} años por talento excepcional avalado (MEN).`
    };
  }

  if (age > VALIDATION_RULES.maxAgeYears) {
    return {
      allowed: false,
      age,
      category: 'fuera_de_rango',
      tone: 'error',
      message: `Fecha incoherente (${age} años): el SENA Colombia no tiene límite legal de edad máxima para ingresar o graduarse, pero supera el rango técnico verificable (máximo ${VALIDATION_RULES.maxAgeYears} años).`
    };
  }

  if (age < VALIDATION_RULES.minVirtualAgeYears) {
    return {
      allowed: true,
      age,
      category: 'talento_excepcional',
      tone: 'warning',
      message: `Talento excepcional (${age} años): ingreso excepcional SENA/MEN (Decreto 1290/2009, valoración de razonamiento y CI >= 120) con autorización de acudiente legal.`
    };
  }

  if (age < VALIDATION_RULES.minPresencialAgeYears) {
    return {
      allowed: true,
      age,
      category: 'media_virtual',
      tone: 'info',
      message: `Edad SENA Media/Virtual (${age} años): apto para formación virtual, cursos complementarios o Articulación con la Media (requiere acudiente legal).`
    };
  }

  if (age < VALIDATION_RULES.adultAgeYears) {
    return {
      allowed: true,
      age,
      category: 'titulada_menor',
      tone: 'info',
      message: `Edad SENA Titulada (${age} años): apto para Técnico/Tecnólogo presencial y virtual (menor de edad, requiere autorización de acudiente).`
    };
  }

  return {
    allowed: true,
    age,
    category: 'estandar_adulto',
    tone: 'success',
    message: `Edad SENA Colombia (${age} años): apto para todos los niveles de formación y graduación (sin límite legal de edad máxima).`
  };
}

function validateBirthDateValue(rawValue, referenceIso = getTodayIsoLocal()) {
  const value = String(rawValue ?? '').trim();
  if (!value) return 'La fecha de nacimiento es obligatoria.';
  if (!isValidIsoDate(value)) {
    return 'Fecha de nacimiento inválida (formato AAAA-MM-DD).';
  }
  if (value >= referenceIso) {
    return 'La fecha de nacimiento debe ser anterior a la fecha actual.';
  }
  if (value < VALIDATION_RULES.minBirthDate) {
    return `La fecha de nacimiento no puede ser anterior a ${VALIDATION_RULES.minBirthDate}.`;
  }
  const eligibility = evaluateSenaAgeEligibility(value, referenceIso);
  if (eligibility && !eligibility.allowed) {
    return eligibility.message;
  }
  return null;
}

function validateAcademicText(rawValue, label, rule) {
  const value = String(rawValue ?? '').trim();
  if (!value) return `El campo ${label} es obligatorio.`;
  if (value.length < rule.min || value.length > rule.max) {
    return `${label} debe tener entre ${rule.min} y ${rule.max} caracteres.`;
  }
  if (countLetters(value) < rule.minLetters) {
    return `${label} debe incluir al menos ${rule.minLetters} letras y no puede ser solo números o símbolos.`;
  }
  if (!rule.pattern.test(value) || hasExcessiveRepeats(value.replace(/\s+/g, ''), 5)) {
    return `${label} contiene caracteres no permitidos o repetidos en exceso.`;
  }
  return null;
}

function validateRequiredDescription(rawValue, label) {
  const value = String(rawValue ?? '').trim();
  if (!value) return `El campo ${label} es obligatorio.`;
  if (value.length < 3 || value.length > VALIDATION_RULES.descripcionMax) {
    return `${label} debe tener entre 3 y ${VALIDATION_RULES.descripcionMax} caracteres.`;
  }
  if (countLetters(value) < 2 || !hasAlphanumeric(value)) {
    return `${label} debe incluir texto descriptivo válido (al menos 2 letras, no solo números o símbolos).`;
  }
  if (hasExcessiveRepeats(value.replace(/\s+/g, ''), 5)) {
    return `${label} contiene caracteres repetidos en exceso.`;
  }
  return null;
}

const FIELD_VALIDATORS = {
  programas: {
    nombre: (v) => validateAcademicText(v, 'Nombre del programa', VALIDATION_RULES.nombrePrograma),
    codigo: (v, { currentId, targetState }) => {
      const code = String(v ?? '').trim();
      if (!code) return 'El código del programa es obligatorio.';
      if (code.length < VALIDATION_RULES.codigoPrograma.min || code.length > VALIDATION_RULES.codigoPrograma.max) {
        return `El código debe tener entre ${VALIDATION_RULES.codigoPrograma.min} y ${VALIDATION_RULES.codigoPrograma.max} caracteres.`;
      }
      if (!VALIDATION_RULES.codigoPrograma.pattern.test(code)) {
        return 'El código solo admite letras, números o guiones (sin espacios ni símbolos especiales).';
      }
      const duplicate = (targetState.programas || []).find(
        p => normalizeKey(p.codigo) === normalizeKey(code) && String(p.id) !== String(currentId)
      );
      return duplicate ? `Código duplicado: ya existe un programa con el código ${code}.` : null;
    },
    nivel: (v) => (
      COLLECTION_SCHEMAS.programas.enumFields.nivel.includes(v)
        ? null
        : 'Selecciona un nivel de formación válido (Tecnólogo, Técnico, Especialización o Curso Corto).'
    ),
    duracion: (v) => {
      if (typeof v !== 'number' || !Number.isInteger(v) || Number.isNaN(v)) {
        return 'La duración es obligatoria y debe ser un número entero de meses.';
      }
      if (v < VALIDATION_RULES.duracionMeses.min || v > VALIDATION_RULES.duracionMeses.max) {
        return `La duración debe estar entre ${VALIDATION_RULES.duracionMeses.min} y ${VALIDATION_RULES.duracionMeses.max} meses.`;
      }
      return null;
    },
    estado: (v) => (typeof v === 'boolean' ? null : 'El estado del programa es obligatorio (Activo o Inactivo).')
  },
  aprendices: {
    documento: (v, { currentId, targetState }) => validateDocumentValue(v, targetState.aprendices, currentId, 'aprendiz'),
    nombres: (v) => validatePersonName(v, 'Nombres'),
    apellidos: (v) => validatePersonName(v, 'Apellidos'),
    correo: (v) => validateEmailValue(v),
    telefono: (v) => validatePhoneValue(v),
    ciudad: (v) => validateCityValue(v),
    fechaNacimiento: (v) => validateBirthDateValue(v),
    estado: (v) => (['Activo', 'Inactivo'].includes(v) ? null : 'El estado del aprendiz es obligatorio ("Activo" o "Inactivo").')
  },
  instructores: {
    documento: (v, { currentId, targetState }) => validateDocumentValue(v, targetState.instructores, currentId, 'instructor'),
    nombres: (v) => validatePersonName(v, 'Nombres'),
    apellidos: (v) => validatePersonName(v, 'Apellidos'),
    correo: (v) => validateEmailValue(v),
    especialidad: (v) => validateAcademicText(v, 'Especialidad', VALIDATION_RULES.especialidad),
    estado: (v) => (typeof v === 'boolean' ? null : 'El estado del instructor es obligatorio (Activo o Inactivo).')
  },
  cursos: {
    nombre: (v, { currentId, targetState }) => {
      const textErr = validateAcademicText(v, 'Nombre del curso', VALIDATION_RULES.nombreCurso);
      if (textErr) return textErr;
      const duplicate = (targetState.cursos || []).find(
        c => normalizeKey(c.nombre) === normalizeKey(v) && String(c.id) !== String(currentId)
      );
      return duplicate ? `Ya existe un curso registrado con el nombre "${String(v).trim()}".` : null;
    },
    descripcion: (v) => validateRequiredDescription(v, 'Descripción'),
    horas: (v) => {
      if (typeof v !== 'number' || !Number.isInteger(v) || Number.isNaN(v)) {
        return 'La intensidad horaria es obligatoria y debe ser un número entero.';
      }
      if (v < VALIDATION_RULES.horasCurso.min || v > VALIDATION_RULES.horasCurso.max) {
        return `Las horas deben estar entre ${VALIDATION_RULES.horasCurso.min} y ${VALIDATION_RULES.horasCurso.max}.`;
      }
      return null;
    },
    instructorId: (v, { targetState }) => {
      if (v === null || v === undefined || String(v).trim() === '') {
        return 'Debes seleccionar un instructor asignado.';
      }
      const instructor = (targetState.instructores || []).find(i => String(i.id) === String(v));
      if (!instructor) return `Integridad referencial: el instructor #${v} no existe.`;
      if (instructor.estado === false) return `El instructor ${instructor.nombres} ${instructor.apellidos} está inactivo.`;
      return null;
    },
    estado: (v) => (['Disponible', 'En Curso', 'Cerrado'].includes(v) ? null : 'El estado del curso es obligatorio.')
  },
  matriculas: {
    aprendizId: (v, { targetState }) => {
      if (v === null || v === undefined || String(v).trim() === '') return 'Debes seleccionar un aprendiz.';
      const aprendiz = (targetState.aprendices || []).find(a => String(a.id) === String(v));
      if (!aprendiz) return `Integridad referencial: el aprendiz #${v} no existe.`;
      if (aprendiz.estado !== 'Activo') {
        return `No se puede matricular a ${aprendiz.nombres} ${aprendiz.apellidos} porque está ${aprendiz.estado}.`;
      }
      return null;
    },
    cursoId: (v, { data, currentId, targetState }) => {
      if (v === null || v === undefined || String(v).trim() === '') return 'Debes seleccionar un curso.';
      const curso = (targetState.cursos || []).find(c => String(c.id) === String(v));
      if (!curso) return `Integridad referencial: el curso #${v} no existe.`;
      if (curso.estado === 'Cerrado') {
        return `No se puede matricular en "${curso.nombre}" porque el curso está Cerrado.`;
      }
      if (data?.aprendizId !== null && data?.aprendizId !== undefined && String(data.aprendizId).trim() !== '') {
        const duplicate = (targetState.matriculas || []).find(
          m =>
            String(m.aprendizId) === String(data.aprendizId) &&
            String(m.cursoId) === String(v) &&
            String(m.id) !== String(currentId) &&
            m.estado !== 'Retirado'
        );
        if (duplicate) {
          return `El aprendiz ya tiene una matrícula vigente (${duplicate.estado}) en "${curso.nombre}".`;
        }
      }
      return null;
    },
    fechaMatricula: (v) => {
      const value = String(v ?? '').trim();
      if (!value) return 'La fecha de matrícula es obligatoria.';
      if (!isValidIsoDate(value)) return 'Fecha de matrícula inválida (AAAA-MM-DD).';
      if (value < VALIDATION_RULES.minAcademicDate) {
        return `La fecha de matrícula no puede ser anterior a ${VALIDATION_RULES.minAcademicDate}.`;
      }
      if (value > getTodayIsoLocal()) {
        return 'La fecha de matrícula no puede ser una fecha futura.';
      }
      return null;
    },
    estado: (v) => (['Matriculado', 'Finalizado', 'Retirado'].includes(v) ? null : 'Estado de matrícula inválido.')
  },
  calificaciones: {
    matriculaId: (v, { currentId, targetState }) => {
      if (v === null || v === undefined || String(v).trim() === '') return 'La matrícula asociada es obligatoria.';
      const matricula = (targetState.matriculas || []).find(m => String(m.id) === String(v));
      if (!matricula) return `Integridad referencial: la matrícula #${v} no existe.`;
      if (matricula.estado === 'Retirado') {
        return 'No se pueden registrar calificaciones sobre una matrícula en estado Retirado.';
      }
      const duplicate = (targetState.calificaciones || []).find(
        q => String(q.matriculaId) === String(v) && String(q.id) !== String(currentId)
      );
      if (duplicate) {
        return `Calificación duplicada: la matrícula #${v} ya tiene una calificación registrada.`;
      }
      return null;
    },
    nota: (v) => {
      if (typeof v !== 'number' || Number.isNaN(v) || !Number.isFinite(v)) {
        return 'La nota es obligatoria y debe ser un número válido entre 0.0 y 5.0.';
      }
      if (v < VALIDATION_RULES.nota.min || v > VALIDATION_RULES.nota.max) {
        return `La nota debe estar entre ${VALIDATION_RULES.nota.min.toFixed(1)} y ${VALIDATION_RULES.nota.max.toFixed(1)}.`;
      }
      return null;
    },
    fecha: (v, { data, targetState }) => {
      const value = String(v ?? '').trim();
      if (!value) return 'La fecha de la calificación es obligatoria.';
      if (!isValidIsoDate(value)) return 'Fecha de calificación inválida (AAAA-MM-DD).';
      if (value < VALIDATION_RULES.minAcademicDate) {
        return `La fecha no puede ser anterior a ${VALIDATION_RULES.minAcademicDate}.`;
      }
      if (value > getTodayIsoLocal()) {
        return 'La fecha de la calificación no puede ser una fecha futura.';
      }
      const matricula = (targetState.matriculas || []).find(m => String(m.id) === String(data?.matriculaId));
      if (matricula?.fechaMatricula && isValidIsoDate(matricula.fechaMatricula) && value < matricula.fechaMatricula) {
        return `Fecha incoherente: no puede ser anterior a la matrícula (${matricula.fechaMatricula}).`;
      }
      return null;
    },
    observacion: (v) => validateRequiredDescription(v, 'Observación')
  }
};

function validateSchemaAndTypes(collection, rawItem) {
  const schema = COLLECTION_SCHEMAS[collection];
  if (!schema) {
    return `Colección no permitida "${collection}".`;
  }
  if (!isPlainObject(rawItem)) {
    return `Cada registro de "${collection}" debe ser un objeto JSON válido.`;
  }

  const unknownKeys = Object.keys(rawItem).filter(k => !schema.allowedFields.includes(k));
  if (unknownKeys.length > 0) {
    return `Campo(s) desconocido(s) en ${collection}: ${unknownKeys.join(', ')}.`;
  }

  if (rawItem.id !== undefined && rawItem.id !== null) {
    const validId = typeof rawItem.id === 'string' || (typeof rawItem.id === 'number' && Number.isFinite(rawItem.id));
    if (!validId || String(rawItem.id).trim() === '') {
      return `Tipo inválido en ${collection}.id: debe ser texto o número no vacío.`;
    }
  }

  for (const field of schema.requiredFields || []) {
    const val = rawItem[field];
    if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
      return `El campo obligatorio "${field}" en ${collection} es requerido.`;
    }
  }

  for (const field of schema.stringFields || []) {
    const val = rawItem[field];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return `Tipo incorrecto en ${collection}.${field}: se esperaba texto (string).`;
    }
  }

  for (const field of schema.integerFields || []) {
    const val = rawItem[field];
    if (val !== undefined && (typeof val !== 'number' || !Number.isInteger(val))) {
      return `Tipo incorrecto en ${collection}.${field}: se esperaba un número entero.`;
    }
  }

  for (const field of schema.numberFields || []) {
    const val = rawItem[field];
    if (val !== undefined && (typeof val !== 'number' || !Number.isFinite(val))) {
      return `Tipo incorrecto en ${collection}.${field}: se esperaba un número válido.`;
    }
  }

  for (const field of schema.booleanFields || []) {
    const val = rawItem[field];
    if (val !== undefined && typeof val !== 'boolean') {
      return `Tipo incorrecto en ${collection}.${field}: se esperaba booleano (true o false).`;
    }
  }

  for (const field of schema.dateFields || []) {
    const val = rawItem[field];
    if (val !== undefined && val !== null && typeof val === 'string' && val.trim() !== '' && !isValidIsoDate(val)) {
      return `Formato de fecha inválido en ${collection}.${field}: usa AAAA-MM-DD.`;
    }
  }

  for (const field of schema.idRefFields || []) {
    const val = rawItem[field];
    if (val !== undefined && val !== null) {
      const validRef = typeof val === 'string' || (typeof val === 'number' && Number.isFinite(val));
      if (!validRef) {
        return `Tipo incorrecto en ${collection}.${field}: la referencia debe ser string o number.`;
      }
    }
  }

  for (const [field, allowed] of Object.entries(schema.enumFields || {})) {
    const val = rawItem[field];
    if (val !== undefined && !allowed.includes(String(val).trim())) {
      return `Valor inválido en ${collection}.${field} ("${val}"): permitidos ${allowed.join(', ')}.`;
    }
  }

  return null;
}

function validateCollectionField(collection, field, value, context = {}) {
  const validators = FIELD_VALIDATORS[collection];
  if (!validators || !validators[field]) return null;
  return validators[field](value, {
    data: context.data || {},
    currentId: context.currentId ?? '',
    targetState: context.targetState || {}
  });
}

function validateCollectionRecord(collection, data, currentId = '', targetState = {}) {
  const schemaError = validateSchemaAndTypes(collection, data);
  const validators = FIELD_VALIDATORS[collection] || {};
  const errorsByField = {};
  let firstFieldError = null;

  for (const field of Object.keys(validators)) {
    const err = validators[field](data[field], { data, currentId, targetState });
    if (err) {
      errorsByField[field] = err;
      if (!firstFieldError) firstFieldError = err;
    }
  }

  return {
    error: firstFieldError || schemaError,
    errorsByField
  };
}

function checkReferentialIntegrityBeforeDelete(resource, id, targetState = {}) {
  const targetId = String(id);
  if (resource === 'aprendices') {
    const deps = (targetState.matriculas || []).filter(m => String(m.aprendizId) === targetId);
    if (deps.length > 0) {
      return `Integridad referencial: el aprendiz tiene ${deps.length} matrícula(s) asociada(s). Elimínalas primero.`;
    }
  } else if (resource === 'instructores') {
    const deps = (targetState.cursos || []).filter(c => String(c.instructorId) === targetId);
    if (deps.length > 0) {
      return `Integridad referencial: el instructor está asignado a ${deps.length} curso(s). Reasígnalos primero.`;
    }
  } else if (resource === 'cursos') {
    const deps = (targetState.matriculas || []).filter(m => String(m.cursoId) === targetId);
    if (deps.length > 0) {
      return `Integridad referencial: el curso tiene ${deps.length} matrícula(s) asociada(s). Elimínalas primero.`;
    }
  } else if (resource === 'matriculas') {
    const deps = (targetState.calificaciones || []).filter(q => String(q.matriculaId) === targetId);
    if (deps.length > 0) {
      return `Integridad referencial: la matrícula tiene ${deps.length} calificación(es) registrada(s). Elimínalas primero.`;
    }
  }
  return null;
}

function cloneStateCollections(source = {}) {
  return {
    programas: [...(source.programas || [])],
    aprendices: [...(source.aprendices || [])],
    instructores: [...(source.instructores || [])],
    cursos: [...(source.cursos || [])],
    matriculas: [...(source.matriculas || [])],
    calificaciones: [...(source.calificaciones || [])]
  };
}

function extractSourceId(rawItem) {
  if (!isPlainObject(rawItem) || rawItem.id === undefined || rawItem.id === null) {
    return null;
  }
  const trimmed = String(rawItem.id).trim();
  return trimmed ? rawItem.id : null;
}

function normalizeFeedItem(collection, rawItem) {
  if (!isPlainObject(rawItem)) {
    return rawItem;
  }

  const normalized = {};
  for (const [key, val] of Object.entries(rawItem)) {
    if (key === 'id') continue;
    normalized[key] = typeof val === 'string' ? val.trim() : val;
  }

  if (collection === 'aprendices' && normalized.estado === undefined) {
    normalized.estado = 'Activo';
  } else if (collection === 'programas' && normalized.estado === undefined) {
    normalized.estado = true;
  } else if (collection === 'instructores' && normalized.estado === undefined) {
    normalized.estado = true;
  } else if (collection === 'cursos') {
    if (normalized.estado === undefined) normalized.estado = 'Disponible';
    if (normalized.instructorId !== undefined) {
      normalized.instructorId = parseReferenceId(normalized.instructorId);
    }
  } else if (collection === 'matriculas') {
    if (normalized.estado === undefined) normalized.estado = 'Matriculado';
    if (normalized.aprendizId !== undefined) normalized.aprendizId = parseReferenceId(normalized.aprendizId);
    if (normalized.cursoId !== undefined) normalized.cursoId = parseReferenceId(normalized.cursoId);
  } else if (collection === 'calificaciones' && normalized.matriculaId !== undefined) {
    normalized.matriculaId = parseReferenceId(normalized.matriculaId);
  }

  return normalized;
}

function validateFeedItem(collection, rawItem, targetState = {}) {
  if (!VALID_COLLECTIONS.includes(collection)) {
    return `Colección no permitida "${collection}". Colecciones válidas: ${VALID_COLLECTIONS.join(', ')}.`;
  }
  const rawSchemaError = validateSchemaAndTypes(collection, rawItem);
  if (rawSchemaError) return rawSchemaError;

  const normalized = normalizeFeedItem(collection, rawItem);
  return validateCollectionRecord(collection, normalized, '', targetState).error;
}

function buildImportOperations(parsed, target) {
  const operations = [];

  if (target === 'root') {
    if (!isPlainObject(parsed)) {
      return { error: 'Para importación en modo raíz, el JSON debe ser un objeto con colecciones válidas.' };
    }
    for (const key of Object.keys(parsed)) {
      if (key === '$schema') continue;
      if (!VALID_COLLECTIONS.includes(key)) {
        return { error: `Colección no válida "${key}". Permitidas: ${VALID_COLLECTIONS.join(', ')}.` };
      }
      const items = parsed[key];
      if (!Array.isArray(items) && !isPlainObject(items)) {
        return { error: `La colección "${key}" debe contener un arreglo de registros o un objeto.` };
      }
    }

    for (const key of IMPORT_ORDER) {
      if (parsed[key] === undefined) continue;
      const list = Array.isArray(parsed[key]) ? parsed[key] : [parsed[key]];
      for (const rawItem of list) {
        operations.push({
          collection: key,
          rawItem,
          sourceId: extractSourceId(rawItem),
          item: normalizeFeedItem(key, rawItem)
        });
      }
    }
  } else {
    if (!VALID_COLLECTIONS.includes(target)) {
      return { error: `Colección destino no válida: "${target}".` };
    }
    let list;
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (isPlainObject(parsed) && Array.isArray(parsed[target])) {
      list = parsed[target];
    } else if (isPlainObject(parsed)) {
      list = [parsed];
    } else {
      return { error: 'El JSON a importar debe ser un objeto o un arreglo de objetos.' };
    }

    for (const rawItem of list) {
      operations.push({
        collection: target,
        rawItem,
        sourceId: extractSourceId(rawItem),
        item: normalizeFeedItem(target, rawItem)
      });
    }
  }

  if (operations.length === 0) {
    return { error: 'No se encontraron registros para importar en el JSON.' };
  }

  return { operations };
}

function validateImportBatch(operations, baseState = {}) {
  const workingState = cloneStateCollections(baseState);
  const batchSourceIds = Object.fromEntries(VALID_COLLECTIONS.map(col => [col, new Set()]));

  for (let idx = 0; idx < operations.length; idx++) {
    const { collection, rawItem, sourceId, item } = operations[idx];
    const targetToValidate = rawItem !== undefined ? rawItem : item;
    const validationError = validateFeedItem(collection, targetToValidate, workingState);
    if (validationError) {
      return `Registro #${idx + 1} (${collection}): ${validationError}`;
    }

    if (sourceId !== null) {
      const sourceKey = String(sourceId);
      if (batchSourceIds[collection].has(sourceKey)) {
        return `Registro #${idx + 1} (${collection}): identificador temporal duplicado "${sourceKey}" dentro del lote.`;
      }
      const collidesServer = (baseState[collection] || []).some(r => String(r.id) === sourceKey);
      if (collidesServer) {
        return `Registro #${idx + 1} (${collection}): el id "${sourceKey}" colisiona con un registro existente en el servidor.`;
      }
      batchSourceIds[collection].add(sourceKey);
    }

    const virtualRecord = {
      ...(isPlainObject(item) ? item : {}),
      id: sourceId !== null ? sourceId : `__lote_${idx + 1}`
    };
    workingState[collection].push(virtualRecord);
  }

  return null;
}

function remapOperationForeignKeys(collection, item, idMap) {
  const payload = { ...item };
  if (collection === 'cursos' && payload.instructorId !== null && payload.instructorId !== undefined) {
    const key = String(payload.instructorId);
    if (idMap.instructores.has(key)) {
      payload.instructorId = idMap.instructores.get(key);
    }
  } else if (collection === 'matriculas') {
    const apKey = String(payload.aprendizId);
    const curKey = String(payload.cursoId);
    if (idMap.aprendices.has(apKey)) {
      payload.aprendizId = idMap.aprendices.get(apKey);
    }
    if (idMap.cursos.has(curKey)) {
      payload.cursoId = idMap.cursos.get(curKey);
    }
  } else if (collection === 'calificaciones') {
    const matKey = String(payload.matriculaId);
    if (idMap.matriculas.has(matKey)) {
      payload.matriculaId = idMap.matriculas.get(matKey);
    }
  }
  return payload;
}

const ValidationService = {
  VALID_COLLECTIONS,
  IMPORT_ORDER,
  COLLECTION_SCHEMAS,
  VALIDATION_RULES,
  FIELD_VALIDATORS,
  isPlainObject,
  getTodayIsoLocal,
  isValidIsoDate,
  calculateAgeFromIso,
  evaluateSenaAgeEligibility,
  parseStrictInteger,
  parseStrictFloat,
  parseReferenceId,
  validateSchemaAndTypes,
  validateCollectionField,
  validateCollectionRecord,
  checkReferentialIntegrityBeforeDelete,
  cloneStateCollections,
  normalizeFeedItem,
  validateFeedItem,
  buildImportOperations,
  validateImportBatch,
  remapOperationForeignKeys
};

if (typeof window !== 'undefined') {
  window.ValidationService = ValidationService;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ValidationService;
}
