const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

/**
 * Copies the existing MongoDB payment history into the PostgreSQL ledger.
 *
 * Safe to run any number of times: every write is an idempotent upsert keyed on
 * the Razorpay payment id / invoice number, so a second run only fills gaps.
 *
 *   npm run db:backfill                 every user with billing data
 *   npm run db:backfill -- --user <id>  one user (Mongo _id)
 *   npm run db:backfill -- --dry-run    count what would be written
 *
 * The mapping itself lives in src/services/billingBackfill.js so the
 * POST /api/billing/sync endpoint behaves identically.
 */

const mongoose = require('mongoose');
const postgres = require('../config/postgres');
const store = require('../services/billingStore');
const { backfillAll } = require('../services/billingBackfill');
const User = require('../models/User');

const args = process.argv.slice(2);
const flagValue = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};

const dryRun = args.includes('--dry-run');
const userId = flagValue('--user');

const run = async () => {
  if (!postgres.isEnabled()) {
    console.error('DATABASE_URL is not set — cannot backfill.');
    process.exitCode = 1;
    return;
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set — nothing to read from.');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected.');

  const summary = await backfillAll(User, {
    userId,
    dryRun,
    onProgress: (progress) => {
      if (progress.users % 25 === 0) {
        console.log(`… ${progress.users} users, ${progress.written} payments written`);
      }
    }
  });

  console.log(`\nUsers with billing data : ${summary.users}`);
  console.log(`Mongo payments seen     : ${summary.payments}`);
  console.log(`Rows written to Postgres: ${summary.written}${dryRun ? ' (dry run)' : ''}`);
  console.log('Postgres counts         :', await store.counts());
};

run()
  .catch((error) => {
    console.error('Backfill failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
    await postgres.close();
  });
