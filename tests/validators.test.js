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
