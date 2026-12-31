import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../backend/src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const raiz = path.resolve(__dirname, '..');

function listarSqlEnOrden(directorio) {
  if (!fs.existsSync(directorio)) return [];
  return fs
    .readdirSync(directorio)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => path.join(directorio, f));
}

async function ejecutarArchivoSql(rutaArchivo) {
  const sql = fs.readFileSync(rutaArchivo, 'utf-8');
  const relativo = path.relative(raiz, rutaArchivo);
  console.log(`  -> Ejecutando ${relativo}`);
  await pool.query(sql);
}

async function main() {
  console.log('=== Migraciones PostgreSQL 18 — SGA-FIS-Integracion ===');

  const archivosCore = listarSqlEnOrden(path.join(raiz, 'database'));
  for (const archivo of archivosCore) {
    await ejecutarArchivoSql(archivo);
  }

  const carpetaSubmodulos = path.join(raiz, 'submodulos');
  if (fs.existsSync(carpetaSubmodulos)) {
    const grupos = fs
      .readdirSync(carpetaSubmodulos)
      .filter((nombre) => nombre.startsWith('grupo-'))
      .sort();

    for (const grupo of grupos) {
      const sqlGrupo = listarSqlEnOrden(path.join(carpetaSubmodulos, grupo, 'database'));
      if (sqlGrupo.length === 0) continue;
      console.log(`  [Módulo ${grupo}]`);
      for (const archivo of sqlGrupo) {
        await ejecutarArchivoSql(archivo);
      }
    }
  }

  console.log('=== Migraciones completadas correctamente ===');
}

main()
  .catch((err) => {
    console.error('Error ejecutando migraciones:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
