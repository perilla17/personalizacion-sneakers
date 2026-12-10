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

export default db;
