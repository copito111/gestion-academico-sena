const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const { createApiClient, ApiError } = require('../front-end/services/api.js');

const TEST_PORT = 3199;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${url}/programas`);
      if (res.ok) return;
    } catch {
      // esperando arranque de json-server
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`json-server no respondió en ${url} tras ${timeoutMs}ms`);
}

test('integración HTTP contra json-server local (GET, POST, PUT, PATCH, DELETE y 404)', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sena-json-test-'));
  const tmpDb = path.join(tmpDir, 'db.json');
  fs.copyFileSync(path.join(__dirname, '..', 'server', 'db.json'), tmpDb);

  const jsonServerBin = path.join(__dirname, '..', 'server', 'node_modules', 'json-server', 'lib', 'bin.js');
  const serverProc = spawn(process.execPath, [jsonServerBin, tmpDb, '--port', String(TEST_PORT)], {
    stdio: 'ignore'
  });

  t.after(() => {
    serverProc.kill();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  await waitForServer(BASE_URL);
  const api = createApiClient(BASE_URL);

  // 1. GET de las 6 colecciones
  const all = await api.fetchAllCollections();
  assert.equal(all.status, 200);
  assert.equal(all.data.programas.length, 2);
  assert.equal(all.data.aprendices.length, 3);
  assert.equal(all.data.instructores.length, 2);
  assert.equal(all.data.cursos.length, 3);
  assert.equal(all.data.matriculas.length, 4);
  assert.equal(all.data.calificaciones.length, 3);

  // 2. POST crear aprendiz
  const created = await api.createRecord('aprendices', {
    documento: '1007778889',
    nombres: 'Valeria',
    apellidos: 'Quintero Díaz',
    correo: 'valeria.quintero@sena.edu.co',
    telefono: '3124567890',
    fechaNacimiento: '2004-06-18',
    ciudad: 'Neiva',
    estado: 'Activo'
  });
  assert.equal(created.status, 201);
  const newId = created.data.id;
  assert.ok(newId);

  // 3. PUT actualizar aprendiz
  const updated = await api.updateRecord('aprendices', newId, {
    ...created.data,
    ciudad: 'Pitalito'
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.ciudad, 'Pitalito');

  // 4. PATCH cambiar estado a Inactivo
  const patched = await api.patchRecord('aprendices', newId, { estado: 'Inactivo' });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.estado, 'Inactivo');

  // 5. DELETE eliminar aprendiz
  const deleted = await api.deleteRecord('aprendices', newId);
  assert.equal(deleted.status, 200);

  // 6. Prueba controlada 404 Not Found
  await assert.rejects(
    () => api.testNotFound('/aprendices/id-inexistente-404'),
    (err) => err instanceof ApiError && err.status === 404
  );
});
