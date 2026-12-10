/**
 * Neon PostgreSQL connection (detailed billing / payments ledger).
 *
 * MongoDB stays the source of truth for the application (users, zones,
 * reports, the `subscription.payments[]` list the apps read). PostgreSQL is the
 * tabular, production-grade finance record: every checkout attempt, payment,
 * invoice, refund, webhook and revenue entry, with full column detail so the
 * data can be queried, audited and exported with plain SQL.
 *
 * Two endpoints are used, exactly as Neon documents:
 *   DATABASE_URL            pooled (-pooler, PgBouncer) → runtime queries
 *   DATABASE_URL_UNPOOLED   direct                      → migrations / backfills
 *
 * Every helper here fails soft: if Postgres is unreachable, `isReady()` returns
 * false and the billing service skips mirroring. A database outage must never
 * take a live payment down.
 */

const { Pool } = require('pg');

const POOL_MAX = Number(process.env.PG_POOL_MAX || 5);
const STATEMENT_TIMEOUT_MS = Number(process.env.PG_STATEMENT_TIMEOUT_MS || 15000);
const SLOW_QUERY_MS = Number(process.env.PG_SLOW_QUERY_MS || 750);

/**
 * Optional resolver override. Some corporate / VPN resolvers refuse to answer
 * for `*.aws.neon.tech`, which surfaces as ENOTFOUND even though the database is
 * perfectly healthy. Setting PG_DNS_SERVERS=8.8.8.8,1.1.1.1 makes Node resolve
 * through those servers instead (net.connect uses dns.lookup, which is patched
 * here). Local-development convenience only — leave unset in production.
 */
const applyDnsOverride = () => {
  const servers = String(process.env.PG_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean);
  if (!servers.length) return;

  const dns = require('dns');
  if (dns.lookup.__jhariyaPatched) return;

  const resolver = new dns.Resolver();
  resolver.setServers(servers);
  const originalLookup = dns.lookup.bind(dns);

  const patched = (hostname, options, callback) => {
    let opts = options;
    let done = callback;
    if (typeof opts === 'function') {
      done = opts;
      opts = {};
    }
    const family = typeof opts === 'number' ? opts : opts && opts.family;
    if (family === 6) return originalLookup(hostname, opts, done);

    resolver.resolve4(hostname, (error, addresses) => {
      if (error || !addresses || !addresses.length) return originalLookup(hostname, opts, done);
      if (opts && opts.all) {
        return done(null, addresses.map((address) => ({ address, family: 4 })), 4);
      }
      return done(null, addresses[0], 4);
    });
  };

  patched.__jhariyaPatched = true;
  dns.lookup = patched;
  console.log('[pg] custom DNS resolver active:', servers.join(', '));
};

applyDnsOverride();


const isEnabled = () =>
  String(process.env.BILLING_DB_ENABLED || 'true').toLowerCase() !== 'false' && Boolean(process.env.DATABASE_URL);

/**
 * node-postgres does not implement SCRAM channel binding, so `channel_binding`
 * from the Neon URL is dropped (it would only ever be a no-op) and SSL is
 * negotiated explicitly below.
 */
const sanitizeUrl = (url) => {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('channel_binding');
    parsed.searchParams.delete('sslmode');
    return parsed.toString();
  } catch (error) {
    return url;
  }
};

/**
 * Neon requires TLS. Full certificate verification is used unless the host's
 * CA chain is unusual, which can be relaxed with PG_SSL_STRICT=false.
 */
const sslConfig = () => {
  if (String(process.env.PG_SSL || 'true').toLowerCase() === 'false') return false;
  const strict = String(process.env.PG_SSL_STRICT || 'true').toLowerCase() !== 'false';
  return { rejectUnauthorized: strict };
};

let pool = null;
let directPool = null;
let connectedOnce = false;
let lastError = null;
let lastErrorAt = null;

const buildPool = (url, label) => {
  const instance = new Pool({
    connectionString: sanitizeUrl(url),
    ssl: sslConfig(),
    max: POOL_MAX,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    statement_timeout: STATEMENT_TIMEOUT_MS,
    query_timeout: STATEMENT_TIMEOUT_MS,
    application_name: `jhariawatch-${label}`
  });

  // An idle client error must never crash the API process.
  instance.on('error', (error) => {
    lastError = error;
    lastErrorAt = new Date();
    console.error('[pg] idle client error:', error.message);
  });

  return instance;
};

/** Runtime pool (pooled endpoint). */
const getPool = () => {
  if (!pool) pool = buildPool(process.env.DATABASE_URL, 'api');
  return pool;
};

/**
 * Direct pool — only used by migrations/backfills, which need a session
 * connection (transaction-mode pooling breaks DDL and session state).
 */
const getDirectPool = () => {
  if (!directPool) {
    directPool = buildPool(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL, 'migrate');
  }
  return directPool;
};


/** Runs a parameterised query on the runtime pool. */
const query = async (text, params = []) => {
  const startedAt = Date.now();
  try {
    const result = await getPool().query(text, params);
    connectedOnce = true;
    lastError = null;
    const elapsed = Date.now() - startedAt;
    if (elapsed > SLOW_QUERY_MS) {
      console.warn(`[pg] slow query ${elapsed}ms:`, text.replace(/\s+/g, ' ').slice(0, 160));
    }
    return result;
  } catch (error) {
    lastError = error;
    lastErrorAt = new Date();
    throw error;
  }
};

/**
 * Runs `fn(client)` inside a single transaction on a dedicated connection.
 * Everything is rolled back if `fn` throws, so a partially written payment can
 * never exist.
 */
const withTransaction = async (fn, executor = null) => {
  const runner = executor || getPool();
  const client = await runner.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    connectedOnce = true;
    lastError = null;
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[pg] rollback failed:', rollbackError.message);
    }
    lastError = error;
    lastErrorAt = new Date();
    throw error;
  } finally {
    client.release();
  }
};

/** Connectivity probe used by /api/health and /api/billing/health. */
const healthCheck = async () => {
  if (!isEnabled()) {
    return { enabled: false, connected: false, reason: 'DATABASE_URL not configured' };
  }
  const startedAt = Date.now();
  try {
    const { rows } = await query(
      `SELECT current_database() AS database, version() AS version, now() AS server_time`
    );
    return {
      enabled: true,
      connected: true,
      database: rows[0].database,
      version: String(rows[0].version).split(' ').slice(0, 2).join(' '),
      serverTime: rows[0].server_time,
      latencyMs: Date.now() - startedAt
    };
  } catch (error) {
    return {
      enabled: true,
      connected: false,
      latencyMs: Date.now() - startedAt,
      error: { message: error.message, code: error.code }
    };
  }
};

const isReady = () => isEnabled() && connectedOnce && !lastError;

const status = () => ({
  enabled: isEnabled(),
  connected: connectedOnce,
  lastError: lastError ? { message: lastError.message, code: lastError.code, at: lastErrorAt } : null,
  pool: pool ? { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount } : null
});

const close = async () => {
  const closers = [pool, directPool]
    .filter(Boolean)
    .map((instance) => instance.end().catch(() => {}));
  pool = null;
  directPool = null;
  connectedOnce = false;
  await Promise.all(closers);
};

module.exports = {
  isEnabled,
  isReady,
  getPool,
  getDirectPool,
  query,
  withTransaction,
  healthCheck,
  status,
  close
};
