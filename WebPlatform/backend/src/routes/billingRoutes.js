/**
 * Billing console API (PostgreSQL ledger).
 *
 *   GET  /api/billing/health                 liveness + connectivity (public)
 *   GET  /api/billing/me/transactions        signed-in user's own payments
 *
 * Admin-only (role "admin" or ADMIN_EMAILS):
 *   GET  /api/billing/summary                revenue, subscribers, conversion
 *   GET  /api/billing/transactions           paginated, filterable payment list
 *   GET  /api/billing/transactions/:ref      one payment + invoice + timeline
 *   GET  /api/billing/invoices/:invoiceNo    one invoice document
 *   GET  /api/billing/revenue/daily          day-wise collections
 *   GET  /api/billing/revenue/monthly        month-wise collections
 *   GET  /api/billing/plans                  per-plan performance
 *   GET  /api/billing/methods                instrument split (UPI/card/...)
 *   GET  /api/billing/customers/top          lifetime value ranking
 *   GET  /api/billing/subscriptions          currently active paid plans
 *   GET  /api/billing/subscriptions/history  plan transitions
 *   GET  /api/billing/checkout/funnel        checkout conversion
 *   GET  /api/billing/gst                    monthly GST summary
 *   GET  /api/billing/ledger                 ledger totals per account
 *   GET  /api/billing/webhooks               gateway deliveries (+ backlog)
 *   POST /api/billing/sync                   replay Mongo → Postgres
 *   POST /api/billing/refunds                record / issue a refund
 *
 * Nothing here can change a plan: MongoDB + Razorpay stay authoritative for
 * entitlement. This is the finance read/write layer.
 */

const express = require('express');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const postgres = require('../config/postgres');
const store = require('../services/billingStore');
const { backfillUser, backfillAll } = require('../services/billingBackfill');

const router = express.Router();

const RAZORPAY_API = 'https://api.razorpay.com/v1';

const ok = (res, data, meta) => res.json({ success: true, data, ...(meta ? { meta } : {}) });

const fail = (res, status, code, en, hi) =>
  res.status(status).json({ success: false, error: { code, message: { en, hi } } });

/** Every ledger endpoint answers 503 while DATABASE_URL is missing. */
const ensureConfigured = (res) => {
  if (postgres.isEnabled()) return true;
  fail(
    res,
    503,
    'BILLING_DB_NOT_CONFIGURED',
    'The billing database is not configured yet.',
    'बिलिंग डेटाबेस अभी कॉन्फ़िगर नहीं है।'
  );
  return false;
};

// ---------------------------------------------------------------------------
// Public / user endpoints
// ---------------------------------------------------------------------------

router.get('/health', async (req, res) => {
  const health = await postgres.healthCheck();
  res.json({
    success: true,
    data: {
      enabled: Boolean(health.enabled),
      connected: Boolean(health.connected),
      latencyMs: health.latencyMs || null,
      version: health.version || null
    }
  });
});

router.get('/me/transactions', authMiddleware, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const result = await store.userPayments(req.userId, { limit: req.query.limit, offset: req.query.offset });
  if (!result) return fail(res, 502, 'LEDGER_UNAVAILABLE', 'Could not read your payments', 'आपके भुगतान पढ़े नहीं जा सके');

  return ok(res, {
    payments: result.items,
    total: result.total,
    totalInr: result.totalInr,
    limit: result.limit,
    offset: result.offset,
    hasMore: result.hasMore
  });
});

// ---------------------------------------------------------------------------
// Admin endpoints
// ---------------------------------------------------------------------------

const adminOnly = [authMiddleware, adminMiddleware];

router.get('/summary', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const summary = await store.summary();
  if (!summary) return fail(res, 502, 'LEDGER_UNAVAILABLE', 'Could not load the summary', 'सारांश लोड नहीं हो सका');
  return ok(res, summary, { generatedAt: new Date().toISOString() });
});

router.get('/transactions', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const result = await store.listPayments({
    limit: req.query.limit,
    offset: req.query.offset,
    status: req.query.status,
    plan: req.query.plan,
    period: req.query.period,
    mode: req.query.mode,
    userId: req.query.userId,
    email: req.query.email,
    from: req.query.from,
    to: req.query.to,
    search: req.query.q || req.query.search
  });
  if (!result) return fail(res, 502, 'LEDGER_UNAVAILABLE', 'Could not list payments', 'भुगतान सूची लोड नहीं हो सकी');
  return ok(res, result);
});

router.get('/transactions/:reference', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const detail = await store.getPayment(req.params.reference);
  if (!detail) return fail(res, 404, 'PAYMENT_NOT_FOUND', 'Payment not found', 'भुगतान नहीं मिला');
  return ok(res, detail);
});

router.get('/invoices/:invoiceNo', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const invoice = await store.getInvoice(req.params.invoiceNo);
  if (!invoice) return fail(res, 404, 'INVOICE_NOT_FOUND', 'Invoice not found', 'इनवॉइस नहीं मिला');
  return ok(res, invoice);
});

router.get('/revenue/daily', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const series = (await store.revenueDaily({ days: req.query.days })) || [];
  return ok(res, { days: Number(req.query.days) || 30, series });
});

router.get('/revenue/monthly', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const series = (await store.revenueMonthly({ months: req.query.months })) || [];
  return ok(res, { months: Number(req.query.months) || 12, series });
});

router.get('/plans', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { plans: (await store.planPerformance()) || [] });
});

router.get('/methods', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { methods: (await store.paymentMethods()) || [] });
});

router.get('/customers/top', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { customers: (await store.topCustomers({ limit: req.query.limit })) || [] });
});

router.get('/subscriptions', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { subscriptions: (await store.activeSubscriptions({ limit: req.query.limit })) || [] });
});

router.get('/subscriptions/history', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const changes = (await store.subscriptionHistory(req.query.userId || null, { limit: req.query.limit })) || [];
  return ok(res, { changes });
});

router.get('/checkout/funnel', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { funnel: (await store.checkoutFunnel({ days: req.query.days })) || [] });
});

router.get('/gst', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { months: (await store.gstSummary()) || [] });
});

router.get('/ledger', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  return ok(res, { accounts: (await store.ledgerTotals()) || [] });
});

router.get('/webhooks', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;
  const unprocessedOnly = String(req.query.unprocessed || '').toLowerCase() === 'true';
  const events = (await store.recentWebhooks({ limit: req.query.limit, onlyUnprocessed: unprocessedOnly })) || [];
  return ok(res, { events });
});

/**
 * Replays MongoDB payment history into PostgreSQL.
 * Body: {} for every user, or { userId } for one user.
 * Idempotent — safe to call after any mirroring gap.
 */
router.post('/sync', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;

  const userId = req.body && req.body.userId ? String(req.body.userId) : null;

  try {
    if (userId) {
      const user = await User.findById(userId);
      if (!user) return fail(res, 404, 'USER_NOT_FOUND', 'Account not found', 'खाता नहीं मिला');

      const result = await backfillUser(user);
      await store.audit({
        actorType: 'admin',
        actorId: req.adminUser?.email || null,
        action: 'billing.sync.user',
        entity: 'customer',
        entityId: userId,
        ip: req.ip,
        userAgent: req.headers['user-agent'] || null,
        metadata: result
      });
      return ok(res, result);
    }

    const summary = await backfillAll(User, {});
    await store.audit({
      actorType: 'admin',
      actorId: req.adminUser?.email || null,
      action: 'billing.sync.all',
      entity: 'billing',
      ip: req.ip,
      userAgent: req.headers['user-agent'] || null,
      metadata: summary
    });
    return ok(res, summary);
  } catch (error) {
    console.error('Billing sync error:', error.message);
    return fail(res, 502, 'SYNC_FAILED', 'Sync failed, check the server logs', 'सिंक विफल, सर्वर लॉग देखें');
  }
});

/**
 * Records a refund in the ledger, and — only when RAZORPAY_REFUNDS_ENABLED=true —
 * asks Razorpay to move the money first.
 *
 * Body: { paymentRef | razorpayPaymentId, amountInr?, reason?, speed?, providerRefundId? }
 */
router.post('/refunds', ...adminOnly, async (req, res) => {
  if (!ensureConfigured(res)) return;

  const body = req.body || {};
  const reference = body.razorpayPaymentId || body.paymentRef;
  if (!reference) {
    return fail(
      res,
      400,
      'MISSING_PAYMENT',
      'paymentRef or razorpayPaymentId is required',
      'paymentRef या razorpayPaymentId आवश्यक है'
    );
  }

  const detail = await store.getPayment(String(reference));
  if (!detail) return fail(res, 404, 'PAYMENT_NOT_FOUND', 'Payment not found', 'भुगतान नहीं मिला');

  const payment = detail.payment;
  const alreadyRefundedPaise = Math.round(Number(payment.refundedInr || 0) * 100);
  const remainingPaise = Math.max(0, payment.amountPaise - alreadyRefundedPaise);
  const requestedPaise = body.amountInr ? Math.round(Number(body.amountInr) * 100) : remainingPaise;

  if (!(requestedPaise > 0)) {
    return fail(res, 400, 'INVALID_AMOUNT', 'Nothing left to refund on this payment', 'इस भुगतान पर रिफ़ंड के लिए कुछ शेष नहीं है');
  }
  if (requestedPaise > remainingPaise) {
    return fail(res, 400, 'AMOUNT_TOO_HIGH', 'Refund exceeds the refundable amount', 'रिफ़ंड राशि से अधिक है');
  }

  const speed = body.speed === 'optimum' ? 'optimum' : 'normal';
  const reason = body.reason ? String(body.reason).slice(0, 250) : null;
  let providerRefundId = body.providerRefundId || null;
  let refundStatus = 'processed';

  const apiEnabled =
    String(process.env.RAZORPAY_REFUNDS_ENABLED || '').toLowerCase() === 'true' &&
    Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  try {
    if (apiEnabled && payment.providerPaymentId) {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const response = await fetch(`${RAZORPAY_API}/payments/${payment.providerPaymentId}/refund`, {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: requestedPaise,
          speed,
          notes: { reason: reason || 'admin refund', initiatedBy: req.adminUser?.email || 'admin' }
        })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error('Razorpay refund failed:', payload?.error?.description || response.status);
        return fail(
          res,
          502,
          'REFUND_FAILED',
          payload?.error?.description || 'Razorpay rejected the refund',
          'रिफ़ंड अस्वीकृत हुआ'
        );
      }

      providerRefundId = payload.id;
      refundStatus = payload.status === 'processed' ? 'processed' : 'pending';
    }

    const recorded = await store.recordRefund({
      paymentRowId: payment.id,
      providerPaymentId: payment.providerPaymentId,
      providerRefundId,
      amountPaise: requestedPaise,
      status: refundStatus,
      speed,
      reason,
      notes: { apiEnabled, admin: req.adminUser?.email || null },
      initiatedBy: req.adminUser?.email || 'admin',
      source: 'manual'
    });

    // Keep the Mongo mirror honest when the whole payment was returned.
    if (recorded && recorded.paymentStatus === 'refunded' && payment.providerPaymentId) {
      const owner = await User.findOne({ 'subscription.payments.paymentId': payment.providerPaymentId });
      if (owner && owner.subscription && Array.isArray(owner.subscription.payments)) {
        const entry = owner.subscription.payments.find((item) => item.paymentId === payment.providerPaymentId);
        if (entry && entry.status !== 'refunded') {
          entry.status = 'refunded';
          await owner.save();
        }
      }
    }

    await store.audit({
      actorType: 'admin',
      actorId: req.adminUser?.email || null,
      action: 'refund.created',
      entity: 'payment',
      entityId: payment.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || null,
      metadata: { requestedPaise, providerRefundId, apiEnabled, reason }
    });

    return ok(res, { ...recorded, apiEnabled });
  } catch (error) {
    console.error('Refund error:', error.message);
    return fail(res, 502, 'REFUND_FAILED', 'Could not process the refund', 'रिफ़ंड प्रोसेस नहीं हो सका');
  }
});

module.exports = router;



