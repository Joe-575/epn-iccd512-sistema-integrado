import pg from 'pg';
import { DATABASE_URL } from './env.js';

const { Pool } = pg;

/**
 * Pool compartido hacia la base de datos institucional `sga_fis_epn` (PostgreSQL 18).
 * Se inyecta en los 7 submódulos mediante `createModuleRouter({ pool, auth })`
 * conforme a las Secciones 4.1, 4.3 y 5 del Contrato de Integración.
 */
export const pool = new Pool(
  DATABASE_URL
    ? { connectionString: DATABASE_URL }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT) || 5432,
        database: process.env.PGDATABASE || 'sga_fis_epn',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres'
      }
);

pool.on('error', (err) => {
  console.error('[DB POOL] Error inesperado en cliente inactivo PostgreSQL:', err.message);
});

/**
 * Verifica si PostgreSQL y el esquema `core.usuarios` están disponibles.
 * @returns {Promise<boolean>}
 */
export async function verificarEsquemaCore() {
  if (!DATABASE_URL && !process.env.PGHOST && !process.env.PGDATABASE) {
    return false;
  }
  try {
    await pool.query('SELECT 1 FROM core.usuarios LIMIT 1');
    return true;
  } catch (err) {
    console.warn(
      `[DB] No se pudo conectar a core.usuarios en PostgreSQL (${err.message}). Se usará el almacén en memoria local.`
    );
    return false;
  }
}
