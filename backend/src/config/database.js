import 'dotenv/config';
import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const archivoActual = fileURLToPath(import.meta.url);
const carpetaBackend = resolve(dirname(archivoActual), '../..');
const enMemoria = process.env.DB_PATH === ':memory:';
const rutaBaseDatos = enMemoria
  ? ':memory:'
  : resolve(carpetaBackend, process.env.DB_PATH || './data/sneakers.sqlite');

if (!enMemoria) mkdirSync(dirname(rutaBaseDatos), { recursive: true });

const db = new Database(rutaBaseDatos);
db.pragma('foreign_keys = ON');

const esquema = readFileSync(
  new URL('../database/schema.sql', import.meta.url),
  'utf8'
);
db.exec(esquema);

// Migración para bases creadas antes de existir el rol usuario:
// agrega la columna que relaciona cada pedido con la cuenta que lo creó.
const columnasPedidos = db.prepare('PRAGMA table_info(pedidos)').all();
if (!columnasPedidos.some((columna) => columna.name === 'usuario_id')) {
  db.exec('ALTER TABLE pedidos ADD COLUMN usuario_id TEXT');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_pedidos_usuario_id ON pedidos(usuario_id)');

export default db;
