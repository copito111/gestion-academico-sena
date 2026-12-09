const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const { createApiClient, ApiError, resolveApiBase } = require('../front-end/services/api.js');

test('resolveApiBase detecta correctamente túnel HTTPS, IP LAN, puerto 3000 y live server local', () => {
  assert.equal(
    resolveApiBase({ location: { protocol: 'https:', hostname: 'sena-demo.lhr.life', port: '', origin: 'https://sena-demo.lhr.life' } }),
    'https://sena-demo.lhr.life'
  );
  assert.equal(
    resolveApiBase({ location: { protocol: 'http:', hostname: '192.168.1.25', port: '3000', origin: 'http://192.168.1.25:3000' } }),
    'http://192.168.1.25:3000'
  );
  assert.equal(
    resolveApiBase({ location: { protocol: 'http:', hostname: 'localhost', port: '3000', origin: 'http://localhost:3000' } }),
    'http://localhost:3000'
  );
  assert.equal(
    resolveApiBase({ location: { protocol: 'http:', hostname: 'localhost', port: '5500', origin: 'http://localhost:5500' } }),
    'http://localhost:3000'
  );
  assert.equal(
    resolveApiBase({ API_BASE_URL: 'https://custom.example.com/', location: { protocol: 'https:', hostname: 'other', port: '', origin: 'https://other' } }),
    'https://custom.example.com'
  );
});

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

test('integración HTTP contra server.mjs (CRUD, no-store, 404 y persistencia tras reinicio)', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sena-json-test-'));
  const tmpDb = path.join(tmpDir, 'db.json');
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'seed-db.json'), tmpDb);

  const serverEntry = path.join(__dirname, '..', 'server', 'server.mjs');
  const startServer = () => spawn(process.execPath, [serverEntry, tmpDb, '--port', String(TEST_PORT)], {
    stdio: 'ignore'
  });

  let serverProc = startServer();
  t.after(() => {
    if (serverProc && !serverProc.killed) serverProc.kill();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  await waitForServer(BASE_URL);
  const api = createApiClient(BASE_URL);

  // 0. Verificar cabecera anti-caché en respuestas REST
  const rawRes = await fetch(`${BASE_URL}/aprendices`);
  assert.match(rawRes.headers.get('cache-control') || '', /no-store/i);

  // 1. GET de las 6 colecciones pobladas
  const all = await api.fetchAllCollections();
  assert.equal(all.status, 200);
  assert.equal(all.data.programas.length, 6);
  assert.equal(all.data.aprendices.length, 8);
  assert.equal(all.data.instructores.length, 5);
  assert.equal(all.data.cursos.length, 6);
  assert.equal(all.data.matriculas.length, 8);
  assert.equal(all.data.calificaciones.length, 6);

  // 2. POST crear aprendiz y verificar persistencia real en disco tras reiniciar el servidor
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

  // Reiniciar servidor sobre el mismo db.json para comprobar persistencia absoluta
  serverProc.kill();
  await new Promise(resolve => setTimeout(resolve, 300));
  serverProc = startServer();
  await waitForServer(BASE_URL);

  const afterRestart = await api.getById('aprendices', newId);
  assert.equal(afterRestart.status, 200);
  assert.equal(afterRestart.data.documento, '1007778889');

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
