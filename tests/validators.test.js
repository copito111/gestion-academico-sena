const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ValidationService = require('../front-end/services/validators.js');
const { rollbackCreatedRecords } = require('../front-end/services/json-center.js');

const seedDb = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fixtures', 'seed-db.json'), 'utf8')
);

test('todos los registros iniciales de server/db.json cumplen el esquema y reglas de negocio', () => {
  for (const collection of ValidationService.VALID_COLLECTIONS) {
    assert.ok(Array.isArray(seedDb[collection]), `Falta la colección ${collection}`);
    for (const item of seedDb[collection]) {
      const schemaErr = ValidationService.validateSchemaAndTypes(collection, item);
      assert.equal(schemaErr, null, `Esquema inválido en ${collection}#${item.id}: ${schemaErr}`);
    }
  }
});

test('aprendices: valida documento numérico, ceros iniciales, secuencias repetidas y duplicados', () => {
  const validWithLeadingZero = {
    documento: '00123456',
    nombres: 'Camila Andrea',
    apellidos: 'Salazar Cruz',
    correo: 'camila.salazar@sena.edu.co',
    telefono: '3154445566',
    fechaNacimiento: '2003-04-12',
    ciudad: 'Neiva',
    estado: 'Activo'
  };
  assert.equal(ValidationService.validateCollectionRecord('aprendices', validWithLeadingZero, '', seedDb).error, null);

  const nonNumeric = { ...validWithLeadingZero, documento: 'AB12345' };
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', nonNumeric, '', seedDb).error,
    /dígitos numéricos/i
  );

  const repeatedDigits = { ...validWithLeadingZero, documento: '11111111' };
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', repeatedDigits, '', seedDb).error,
    /secuencia idéntica/i
  );

  const duplicateDoc = { ...validWithLeadingZero, documento: '1001234567' };
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', duplicateDoc, '', seedDb).error,
    /Documento duplicado/i
  );

  const futureBirth = { ...validWithLeadingZero, fechaNacimiento: '2099-01-01' };
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', futureBirth, '', seedDb).error,
    /anterior a la fecha actual/i
  );
});

test('programas: admite códigos alfanuméricos SENA (ADSO/DSI/228106) y bloquea duplicados sin importar mayúsculas', () => {
  const validProg = {
    nombre: 'Gestión de Seguridad Informática',
    codigo: 'GSI-228199',
    nivel: 'Tecnólogo',
    duracion: 24,
    estado: true
  };
  assert.equal(ValidationService.validateCollectionRecord('programas', validProg, '', seedDb).error, null);

  const duplicateCode = { ...validProg, codigo: 'adso' };
  assert.match(
    ValidationService.validateCollectionRecord('programas', duplicateCode, '', seedDb).error,
    /Código duplicado/i
  );

  const badDuration = { ...validProg, duracion: 0 };
  assert.match(
    ValidationService.validateCollectionRecord('programas', badDuration, '', seedDb).error,
    /entre 1 y 120 meses/i
  );
});

test('matrículas y calificaciones: valida integridad referencial, estado activo, unicidad y coherencia de fechas', () => {
  const inactiveAprendizMat = {
    aprendizId: 3,
    cursoId: 1,
    fechaMatricula: '2026-11-10',
    estado: 'Matriculado'
  };
  assert.match(
    ValidationService.validateCollectionRecord('matriculas', inactiveAprendizMat, '', seedDb).error,
    /Inactivo/i
  );

  const duplicateMat = {
    aprendizId: 1,
    cursoId: 1,
    fechaMatricula: '2026-11-10',
    estado: 'Matriculado'
  };
  assert.match(
    ValidationService.validateCollectionRecord('matriculas', duplicateMat, '', seedDb).error,
    /matrícula vigente/i
  );

  const retiredCalif = {
    matriculaId: 4,
    nota: 4.0,
    observacion: 'Intento sobre retiro',
    fecha: '2026-11-10'
  };
  assert.match(
    ValidationService.validateCollectionRecord('calificaciones', retiredCalif, '', seedDb).error,
    /Retirado/i
  );

  const duplicateCalif = {
    matriculaId: 1,
    nota: 4.2,
    observacion: 'Nota duplicada',
    fecha: '2026-11-20'
  };
  assert.match(
    ValidationService.validateCollectionRecord('calificaciones', duplicateCalif, '', seedDb).error,
    /Calificación duplicada/i
  );

  const dateBeforeMat = {
    matriculaId: 1,
    nota: 4.2,
    observacion: 'Fecha incoherente',
    fecha: '2026-10-15'
  };
  assert.match(
    ValidationService.validateCollectionRecord('calificaciones', dateBeforeMat, '1', seedDb).error,
    /anterior a la matrícula/i
  );
});

test('integridad referencial al eliminar bloquea registros padre con dependencias activas', () => {
  assert.match(ValidationService.checkReferentialIntegrityBeforeDelete('aprendices', '1', seedDb), /matrícula/i);
  assert.match(ValidationService.checkReferentialIntegrityBeforeDelete('instructores', '1', seedDb), /curso/i);
  assert.match(ValidationService.checkReferentialIntegrityBeforeDelete('cursos', '1', seedDb), /matrícula/i);
  assert.match(ValidationService.checkReferentialIntegrityBeforeDelete('matriculas', '1', seedDb), /calificación/i);
  assert.equal(ValidationService.checkReferentialIntegrityBeforeDelete('programas', '1', seedDb), null);
});

test('Centro JSON: rechaza campos desconocidos, aplica orden topológico y remapea llaves foráneas', () => {
  const unknownFieldErr = ValidationService.validateSchemaAndTypes('programas', {
    nombre: 'Programa Demo',
    codigo: 'DEMO1',
    nivel: 'Técnico',
    duracion: 12,
    campoExtra: 'invalido'
  });
  assert.match(unknownFieldErr, /Campo\(s\) desconocido\(s\)/i);

  const batchPayload = {
    calificaciones: [
      { matriculaId: 'tmp-mat', nota: 4.7, observacion: 'Aprobado en lote', fecha: '2026-11-25' }
    ],
    matriculas: [
      { id: 'tmp-mat', aprendizId: 'tmp-ap', cursoId: 'tmp-cur', fechaMatricula: '2026-11-20', estado: 'Matriculado' }
    ],
    cursos: [
      { id: 'tmp-cur', nombre: 'Arquitectura REST SENA', descripcion: 'Curso de pruebas', horas: 40, instructorId: 'tmp-inst', estado: 'Disponible' }
    ],
    aprendices: [
      {
        id: 'tmp-ap',
        documento: '1009876543',
        nombres: 'Sofía',
        apellidos: 'Castro',
        correo: 'sofia@sena.edu.co',
        telefono: '3157778899',
        fechaNacimiento: '2004-03-22',
        ciudad: 'Neiva',
        estado: 'Activo'
      }
    ],
    instructores: [
      { id: 'tmp-inst', documento: '44556677', nombres: 'Diego', apellidos: 'Rojas', correo: 'diego@sena.edu.co', especialidad: 'APIs REST', estado: true }
    ]
  };

  const built = ValidationService.buildImportOperations(batchPayload, 'root');
  assert.equal(built.error, undefined);
  assert.deepEqual(
    built.operations.map(op => op.collection),
    ['instructores', 'aprendices', 'cursos', 'matriculas', 'calificaciones']
  );

  const batchErr = ValidationService.validateImportBatch(built.operations, seedDb);
  assert.equal(batchErr, null);

  const idMap = {
    programas: new Map(),
    instructores: new Map([['tmp-inst', '91']]),
    aprendices: new Map([['tmp-ap', '92']]),
    cursos: new Map([['tmp-cur', '93']]),
    matriculas: new Map([['tmp-mat', '94']]),
    calificaciones: new Map()
  };

  const remappedMat = ValidationService.remapOperationForeignKeys(
    'matriculas',
    { aprendizId: 'tmp-ap', cursoId: 'tmp-cur', fechaMatricula: '2026-11-20', estado: 'Matriculado' },
    idMap
  );
  assert.equal(remappedMat.aprendizId, '92');
  assert.equal(remappedMat.cursoId, '93');
});

test('Centro JSON: rollback compensatorio elimina registros creados en orden inverso', async () => {
  const deletedOrder = [];
  const fakeApi = {
    async deleteRecord(collection, id) {
      deletedOrder.push(`${collection}:${id}`);
    }
  };

  const result = await rollbackCreatedRecords(
    [
      { collection: 'instructores', id: '10' },
      { collection: 'cursos', id: '20' },
      { collection: 'matriculas', id: '30' }
    ],
    fakeApi
  );

  assert.equal(result.failedRollback.length, 0);
  assert.deepEqual(deletedOrder, ['matriculas:30', 'cursos:20', 'instructores:10']);
});

test('ninguna casilla puede quedar vacía en ninguno de los 6 módulos y se valida su formato específico', () => {
  const validByCollection = {
    programas: {
      nombre: 'Desarrollo de Aplicaciones Móviles',
      codigo: 'DAM-228199',
      nivel: 'Tecnólogo',
      duracion: 24,
      estado: true
    },
    aprendices: {
      documento: '1006667778',
      nombres: 'Valentina',
      apellidos: 'Morales Díaz',
      correo: 'valentina.morales@sena.edu.co',
      telefono: '3189990011',
      fechaNacimiento: '2003-09-14',
      ciudad: 'Neiva',
      estado: 'Activo'
    },
    instructores: {
      documento: '33445566',
      nombres: 'Héctor',
      apellidos: 'Sánchez López',
      correo: 'hector.sanchez@sena.edu.co',
      especialidad: 'Ingeniería de Software',
      estado: true
    },
    cursos: {
      nombre: 'Pruebas Automatizadas Web',
      descripcion: 'Aseguramiento de calidad y pruebas end to end',
      horas: 40,
      instructorId: 1,
      estado: 'Disponible'
    },
    matriculas: {
      aprendizId: 2,
      cursoId: 2,
      fechaMatricula: '2026-11-18',
      estado: 'Matriculado'
    },
    calificaciones: {
      matriculaId: 2,
      nota: 4.3,
      observacion: 'Cumple con todas las evidencias de aprendizaje',
      fecha: '2026-11-22'
    }
  };

  for (const [collection, sample] of Object.entries(validByCollection)) {
    const currentId = collection === 'calificaciones' ? '2' : '';
    const okRes = ValidationService.validateCollectionRecord(collection, sample, currentId, seedDb);
    assert.equal(okRes.error, null, `Registro válido falló en ${collection}: ${okRes.error}`);

    for (const field of Object.keys(sample)) {
      const emptyVal = typeof sample[field] === 'number' ? NaN : typeof sample[field] === 'boolean' ? '' : '';
      const withEmpty = { ...sample, [field]: emptyVal };
      const res = ValidationService.validateCollectionRecord(collection, withEmpty, currentId, seedDb);
      assert.ok(
        res.error,
        `Se permitió campo vacío "${field}" en la colección "${collection}"`
      );
    }
  }

  // Validaciones de formato específico por casilla
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', { ...validByCollection.aprendices, telefono: '318-ABC-001' }, '', seedDb).error,
    /dígitos numéricos/i
  );
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', { ...validByCollection.aprendices, ciudad: 'Neiva 123' }, '', seedDb).error,
    /no puede contener números/i
  );
  assert.match(
    ValidationService.validateCollectionRecord('cursos', { ...validByCollection.cursos, descripcion: '!!!' }, '', seedDb).error,
    /texto descriptivo válido/i
  );
  assert.match(
    ValidationService.validateCollectionRecord('calificaciones', { ...validByCollection.calificaciones, observacion: '---' }, '2', seedDb).error,
    /texto descriptivo válido/i
  );
  assert.match(
    ValidationService.validateCollectionRecord('calificaciones', { ...validByCollection.calificaciones, nota: 5.5 }, '2', seedDb).error,
    /entre 0\.0 y 5\.0/i
  );
});

test('SENA Colombia: valida franjas de edad (talento excepcional 10-13, Media/Virtual 14-15, Titulada 16-17, adultos sin tope legal y rechazos <10 / >100)', () => {
  const ref = '2026-12-09';

  const tooYoung = ValidationService.evaluateSenaAgeEligibility('2018-06-15', ref);
  assert.equal(tooYoung.allowed, false);
  assert.equal(tooYoung.category, 'no_admitido');
  assert.equal(tooYoung.age, 8);
  assert.match(tooYoung.message, /talento excepcional/i);

  const gifted = ValidationService.evaluateSenaAgeEligibility('2014-05-10', ref);
  assert.equal(gifted.allowed, true);
  assert.equal(gifted.category, 'talento_excepcional');
  assert.equal(gifted.tone, 'warning');
  assert.equal(gifted.age, 12);
  assert.match(gifted.message, /Decreto 1290|CI >= 120/i);

  const mediaVirtual = ValidationService.evaluateSenaAgeEligibility('2011-04-20', ref);
  assert.equal(mediaVirtual.allowed, true);
  assert.equal(mediaVirtual.category, 'media_virtual');
  assert.equal(mediaVirtual.tone, 'info');
  assert.equal(mediaVirtual.age, 15);
  assert.match(mediaVirtual.message, /Articulación con la Media/i);

  const tituladaMenor = ValidationService.evaluateSenaAgeEligibility('2009-08-01', ref);
  assert.equal(tituladaMenor.allowed, true);
  assert.equal(tituladaMenor.category, 'titulada_menor');
  assert.equal(tituladaMenor.tone, 'info');
  assert.equal(tituladaMenor.age, 17);

  const seniorAdult = ValidationService.evaluateSenaAgeEligibility('1944-03-15', ref);
  assert.equal(seniorAdult.allowed, true);
  assert.equal(seniorAdult.category, 'estandar_adulto');
  assert.equal(seniorAdult.tone, 'success');
  assert.equal(seniorAdult.age, 82);
  assert.match(seniorAdult.message, /sin límite legal de edad máxima/i);

  const overTechCap = ValidationService.evaluateSenaAgeEligibility('1921-01-10', ref);
  assert.equal(overTechCap.allowed, false);
  assert.equal(overTechCap.category, 'fuera_de_rango');
  assert.equal(overTechCap.age, 105);
  assert.match(overTechCap.message, /máximo 100 años/i);

  // Verificación integrada sobre validateCollectionRecord('aprendices', ...) con fechas relativas a hoy
  const [todayYear, todayMonth, todayDay] = ValidationService.getTodayIsoLocal().split('-').map(Number);
  const isoYearsAgo = (years) => {
    const safeDay = String(Math.min(todayDay, 28)).padStart(2, '0');
    const safeMonth = String(todayMonth).padStart(2, '0');
    return `${todayYear - years}-${safeMonth}-${safeDay}`;
  };

  const baseAprendiz = {
    documento: '1007778889',
    nombres: 'Samuel David',
    apellidos: 'Quintero Ríos',
    correo: 'samuel.quintero@sena.edu.co',
    telefono: '3108887766',
    ciudad: 'Bogotá',
    estado: 'Activo'
  };

  assert.match(
    ValidationService.validateCollectionRecord('aprendices', { ...baseAprendiz, fechaNacimiento: isoYearsAgo(9) }, '', seedDb).error,
    /Edad no admitida/i
  );
  assert.equal(
    ValidationService.validateCollectionRecord('aprendices', { ...baseAprendiz, fechaNacimiento: isoYearsAgo(12) }, '', seedDb).error,
    null
  );
  assert.equal(
    ValidationService.validateCollectionRecord('aprendices', { ...baseAprendiz, fechaNacimiento: isoYearsAgo(15) }, '', seedDb).error,
    null
  );
  assert.equal(
    ValidationService.validateCollectionRecord('aprendices', { ...baseAprendiz, fechaNacimiento: isoYearsAgo(82) }, '', seedDb).error,
    null
  );
  assert.match(
    ValidationService.validateCollectionRecord('aprendices', { ...baseAprendiz, fechaNacimiento: isoYearsAgo(105) }, '', seedDb).error,
    /rango técnico verificable|rango histórico/i
  );
});
