/** Applies schema.sql. Runs automatically on boot, or manually via `npm run migrate`. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('migrate');
const here = path.dirname(fileURLToPath(import.meta.url));

export async function migrate() {
  const sql = await readFile(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(sql);
  log.info('Schema is up to date');
}

// Allow `tsx src/db/migrate.ts`
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  migrate()
    .then(() => pool.end())
    .catch((err) => {
      log.error('Migration failed', err);
      process.exit(1);
    });
}
