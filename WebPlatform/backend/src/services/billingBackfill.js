/**
 * Backfill / reconciliation: replays MongoDB payment history into PostgreSQL.
 *
 * Used by the `npm run db:backfill` CLI and by POST /api/billing/sync, so the
 * exact same mapping rules apply in both paths. Every write is idempotent
 * (payment id / invoice number), which makes repeated runs harmless.
 */

const billing = require('../config/billing');
const store = require('./billingStore');

const planOf = (value) => (value === 'builder' ? 'builder' : 'pro');

const planName = (plan) =>
  plan === 'builder'
    ? { en: 'Builder & Institution', hi: 'बिल्डर और संस्थान' }
    : { en: 'Pro', hi: 'प्रो' };

/** Mongo payment status → Postgres payment status. */
const mapStatus = (status) => {
  if (status === 'refunded') return { status: 'refunded', captured: true };
  if (status === 'failed') return { status: 'failed', captured: false };
  return { status: 'captured', captured: true };
};

/**
 * Mirrors one user's subscription state and every payment entry.
 * Returns { payments, written, skipped }.
 */
const backfillUser = async (user, options = {}) => {
  const sub = user?.subscription || {};
  const payments = Array.isArray(sub.payments) ? sub.payments : [];
  const seller = billing.seller();

  if (options.dryRun) {
    return { userId: String(user._id), payments: payments.length, written: 0, dryRun: true };
  }

  await store.syncSubscription(user, {
    source: 'admin_sync',
    reason: payments.length ? 'backfill' : 'backfill_state',
    forceLog: true,
    metadata: { backfill: true }
  });

  let written = 0;

  for (const entry of payments) {
    const plan = planOf(entry.plan);
    const mapping = mapStatus(entry.status);
    const invoiceNo = entry.invoiceNo || null;
    const amountPaise = Math.round(Number(entry.amount || 0) * 100);

    const saved = await store.recordPayment({
      user,
      plan,
      period: entry.period === 'yearly' ? 'yearly' : 'monthly',
      amountPaise,
      paymentId: entry.paymentId || null,
      linkId: entry.paymentLinkId || null,
      status: mapping.status,
      captured: mapping.captured,
      method: entry.method || null,
      paidAt: entry.paidAt || null,
      periodStart: entry.periodStart || entry.paidAt || null,
      periodEnd: entry.periodEnd || null,
      invoiceNo,
      invoiceSequence: invoiceNo ? Number(String(invoiceNo).split('/').pop()) || null : null,
      seller,
      planNames: planName(plan),
      description: `Backfilled from MongoDB — ${plan} ${entry.period || 'monthly'}`,
      source: 'admin_sync',
      notes: { backfill: true, mongoPaymentId: entry.paymentId || null },
      receiptToken: invoiceNo ? billing.receiptToken(invoiceNo) : null,
      receiptUrl: invoiceNo ? billing.receiptLink(invoiceNo) : null
    });

    if (saved) written += 1;
  }

  return { userId: String(user._id), payments: payments.length, written };
};

/**
 * Replays every user that has billing data. `User` is injected to keep this
 * service free of a hard MongoDB dependency at require time.
 */
const backfillAll = async (User, options = {}) => {
  const filter = options.userId ? { _id: options.userId } : {};
  const cursor = User.find(filter)
    .select('email name phone preferredLanguage occupation organization addressDetails role subscription')
    .cursor();

  const summary = { users: 0, payments: 0, written: 0 };

  for await (const user of cursor) {
    const hasFinanceData =
      Boolean(options.userId) ||
      Boolean(user.subscription && (user.subscription.plan !== 'free' || (user.subscription.payments || []).length));
    if (!hasFinanceData) continue;

    const result = await backfillUser(user, options);
    summary.users += 1;
    summary.payments += result.payments;
    summary.written += result.written;
    if (options.onProgress) options.onProgress(summary);
  }

  return summary;
};

module.exports = { backfillUser, backfillAll, mapStatus, planOf };
