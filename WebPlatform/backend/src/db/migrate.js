const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

/**
 * Applies src/db/schema.sql to Neon PostgreSQL.
 *
 * Uses the DIRECT connection (DATABASE_URL_UNPOOLED) because DDL and the
 * DO/plpgsql blocks need a session connection, not a transaction-mode pooled
 * one. The whole file runs inside a single transaction: it either fully applies
 * or leaves the database untouched.
 *
 *   npm run db:migrate            apply schema
 *   npm run db:migrate -- --check only report what exists
 */

const fs = require('fs');
const postgres = require('../config/postgres');

const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

const report = async () => {
  const tables = await postgres.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'billing' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );
  const views = await postgres.query(
    `SELECT table_name FROM information_schema.views
     WHERE table_schema = 'billing' ORDER BY table_name`
  );
  const versions = await postgres.query(
    `SELECT version, applied_at FROM billing.schema_migrations ORDER BY applied_at`
  );

  console.log('\nTables :', tables.rows.map((row) => row.table_name).join(', ') || '(none)');
  console.log('Views  :', views.rows.map((row) => row.table_name).join(', ') || '(none)');
  console.log('Version:', versions.rows.map((row) => row.version).join(', ') || '(none)');
};

const migrate = async () => {
  if (!postgres.isEnabled()) {
    console.error('DATABASE_URL is not set — nothing to migrate.');
    process.exitCode = 1;
    return;
  }

  const checkOnly = process.argv.includes('--check');

  try {
    await postgres.query('SELECT 1');
    console.log('Connected to Neon PostgreSQL.');
  } catch (error) {
    console.error('Cannot reach PostgreSQL:', error.message);
    process.exitCode = 1;
    return;
  }

  if (checkOnly) {
    await report();
    return;
  }

  const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
  console.log(`Applying ${path.basename(SCHEMA_FILE)} (${sql.length} bytes) …`);

  const startedAt = Date.now();
  await postgres.withTransaction(async (client) => {
    await client.query(sql);
  }, postgres.getDirectPool());

  console.log(`Schema applied in ${Date.now() - startedAt} ms.`);
  await report();
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    if (error.position) console.error('Error at position', error.position);
    process.exitCode = 1;
  })
  .finally(async () => {
    await postgres.close();
  });
