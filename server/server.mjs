// Servidor local persistente sobre json-server con escritura atómica serializada
// y cabeceras Cache-Control: no-store para evitar pérdida o caché obsoleta al recargar en móvil/PC.

import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Low } from 'lowdb';
import { createApp } from './node_modules/json-server/lib/app.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseCliArgs(argv) {
  let dbFile = join(__dirname, 'db.json');
  let port = Number(process.env.PORT || 3000);
  let host = process.env.HOST || '0.0.0.0';
  const staticDirs = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if ((arg === '-p' || arg === '--port') && argv[i + 1]) {
      port = Number(argv[++i]);
    } else if ((arg === '-h' || arg === '--host') && argv[i + 1]) {
      host = argv[++i];
    } else if ((arg === '-s' || arg === '--static') && argv[i + 1]) {
      staticDirs.push(argv[++i]);
    } else if (!arg.startsWith('-')) {
      dbFile = isAbsolute(arg) ? arg : resolve(process.cwd(), arg);
    }
  }

  if (staticDirs.length === 0) {
    const defaultFrontEnd = resolve(__dirname, '..', 'front-end');
    if (existsSync(defaultFrontEnd)) {
      staticDirs.push(defaultFrontEnd);
    }
  }

  return { dbFile, port, host, staticDirs };
}

class AtomicJsonFileAdapter {
  #filePath;
  #writeQueue = Promise.resolve();

  constructor(filePath) {
    this.#filePath = filePath;
  }

  async read() {
    if (!existsSync(this.#filePath)) {
      return null;
    }
    const raw = readFileSync(this.#filePath, 'utf8').trim();
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    delete parsed.$schema;
    for (const value of Object.values(parsed)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item && typeof item === 'object' && typeof item.id === 'number') {
            item.id = String(item.id);
          }
        }
      }
    }
    return parsed;
  }

  async write(data) {
    const snapshot = JSON.stringify(data, null, 2) + '\n';
    const tmpPath = `${this.#filePath}.${process.pid}.tmp`;
    this.#writeQueue = this.#writeQueue.then(() => {
      writeFileSync(tmpPath, snapshot, 'utf8');
      renameSync(tmpPath, this.#filePath);
    });
    return this.#writeQueue;
  }
}

const { dbFile, port, host, staticDirs } = parseCliArgs(process.argv.slice(2));

if (!existsSync(dbFile)) {
  console.error(`No se encontró el archivo de base de datos: ${dbFile}`);
  process.exit(1);
}

const adapter = new AtomicJsonFileAdapter(dbFile);
const db = new Low(adapter, {});
await db.read();

if (!db.data || Object.keys(db.data).length === 0) {
  console.error(`El archivo ${dbFile} está vacío o inválido.`);
  process.exit(1);
}

const app = createApp(db, { logger: false, static: staticDirs });

// Inyectar cabeceras anti-caché en cada petición HTTP antes de delegar a json-server
const server = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const isStaticAsset = /\.(css|js|png|jpg|jpeg|svg|ico|woff2?)$/i.test(urlPath);
  if (isStaticAsset) {
    res.setHeader('Cache-Control', 'no-cache');
  } else {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  app.handler(req, res);
});

server.listen(port, host, () => {
  console.log(`Gestión Académica SENA — Servidor JSON persistente en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/`);
  console.log(`Base de datos atómica: ${dbFile}`);
  console.log(`Colecciones activas: ${Object.keys(db.data).join(', ')}`);
});
