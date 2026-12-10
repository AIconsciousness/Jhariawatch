/**
 * Billing store — the PostgreSQL side of the money system.
 *
 * MongoDB remains the source of truth for the app (users, the
 * `subscription.payments[]` list the mobile app reads). Every write here is an
 * idempotent mirror into the tabular ledger, wrapped in `safe()` so a Postgres
 * outage is logged and skipped instead of failing a live payment.
 *
 * Idempotency rules:
 *   payments   unique on (provider, provider_payment_id)
 *   invoices   unique on invoice_no
 *   webhooks   unique on (provider, provider_event_id)
 *   refunds    unique on (provider, provider_refund_id)
 *   ledger     rows are rewritten per payment inside the same transaction
 *
 * Verify/webhook/replay therefore converge on exactly one row per real event.
 */

const crypto = require('crypto');
const postgres = require('../config/postgres');

const PAISE = 100;

const isEnabled = () => postgres.isEnabled();

/** JSON params are sent as text so jsonb columns never receive [object Object]. */
const json = (value) => {
  if (value === undefined || value === null) return null;
  try {
    return JSON.stringify(value);
  } catch (error) {
    return null;
  }
};

const toDate = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toPaise = (amount) => Math.round(Number(amount || 0) * PAISE);

/** Indian financial year: 2026-04-01 → "2026-27". */
const financialYear = (date = new Date()) => {
  const d = toDate(date) || new Date();
  const year = d.getUTCMonth() + 1 >= 4 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
};

/** test vs live, taken from the Razorpay key actually in use. */
const providerMode = () => (String(process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_live') ? 'live' : 'test');

/**
 * Runs a ledger write and swallows failures: the app must keep working when
 * Postgres is unreachable, and the backfill endpoint repairs any gap later.
 */
const safe = async (label, fn, fallback = null) => {
  if (!isEnabled()) return fallback;
  try {
    return await fn();
  } catch (error) {
    console.error(`[billing] ${label} failed:`, error.message);
    return fallback;
  }
};

/**
 * Upserts the billing identity of a user and returns { id, user_id }.
 * Required before any payment/checkout row (they carry a foreign key).
 */
const ensureCustomer = async (client, user) => {
  const address = user?.addressDetails || {};
  const userId = String(user?._id || user?.id || '');
  if (!userId) throw new Error('ensureCustomer: user id missing');

  const result = await client.query(
    `INSERT INTO billing.customers (
       user_id, email, full_name, phone, preferred_language, occupation, organization,
       address_area, address_street, address_landmark, address_pincode,
       nearby_mining_site, address_json
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (user_id) DO UPDATE SET
       email              = EXCLUDED.email,
       full_name          = COALESCE(EXCLUDED.full_name, billing.customers.full_name),
       phone              = COALESCE(EXCLUDED.phone, billing.customers.phone),
       preferred_language = COALESCE(EXCLUDED.preferred_language, billing.customers.preferred_language),
       occupation         = COALESCE(EXCLUDED.occupation, billing.customers.occupation),
       organization       = COALESCE(EXCLUDED.organization, billing.customers.organization),
       address_area       = COALESCE(EXCLUDED.address_area, billing.customers.address_area),
       address_street     = COALESCE(EXCLUDED.address_street, billing.customers.address_street),
       address_landmark   = COALESCE(EXCLUDED.address_landmark, billing.customers.address_landmark),
       address_pincode    = COALESCE(EXCLUDED.address_pincode, billing.customers.address_pincode),
       nearby_mining_site = COALESCE(EXCLUDED.nearby_mining_site, billing.customers.nearby_mining_site),
       address_json       = COALESCE(EXCLUDED.address_json, billing.customers.address_json)
     RETURNING id, user_id`,
    [
      userId,
      String(user?.email || '').trim().toLowerCase(),
      user?.name || null,
      user?.phone || null,
      user?.preferredLanguage || null,
      user?.occupation || null,
      user?.organization || null,
      address.area || null,
      address.street || null,
      address.landmark || null,
      address.pincode || null,
      address.nearbyMiningSite || null,
      Object.keys(address).length ? json(address) : null
    ]
  );

  return result.rows[0];
};

/**
 * Mirrors the Mongoose `user.subscription` object into billing.subscriptions and
 * appends a billing.subscription_changes row whenever the plan really moved.
 * Must be called with an open client (it takes part in the caller's transaction).
 */
const writeSubscription = async (client, user, options = {}) => {
  const sub = (user?.subscription && (user.subscription.toObject?.() || user.subscription)) || {};
  const userId = String(user?._id || user?.id || '');
  const plan = ['free', 'pro', 'builder'].includes(sub.plan) ? sub.plan : 'free';
  const status = ['active', 'pending', 'cancelled', 'expired'].includes(sub.status) ? sub.status : 'active';
  const period = sub.period === 'yearly' ? 'yearly' : 'monthly';
  const startedAt = toDate(sub.startedAt);
  const expiresAt = toDate(sub.expiresAt);
  const isActive = plan !== 'free' && status === 'active' && Boolean(expiresAt) && expiresAt.getTime() > Date.now();
  const daysRemaining = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 86400000)) : null;

  const existing = await client.query('SELECT * FROM billing.subscriptions WHERE user_id = $1', [userId]);
  const previous = existing.rows[0] || null;

  const saved = await client.query(
    `INSERT INTO billing.subscriptions (
       user_id, plan, status, billing_period, provider, payment_id, invoice_no,
       amount_paid_paise, started_at, expires_at, report_frequency, is_active, days_remaining
     ) VALUES ($1,$2,$3,$4,'razorpay',$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (user_id) DO UPDATE SET
       plan              = EXCLUDED.plan,
       status            = EXCLUDED.status,
       billing_period    = EXCLUDED.billing_period,
       payment_id        = COALESCE(EXCLUDED.payment_id, billing.subscriptions.payment_id),
       invoice_no        = COALESCE(EXCLUDED.invoice_no, billing.subscriptions.invoice_no),
       amount_paid_paise = EXCLUDED.amount_paid_paise,
       started_at        = COALESCE(EXCLUDED.started_at, billing.subscriptions.started_at),
       expires_at        = COALESCE(EXCLUDED.expires_at, billing.subscriptions.expires_at),
       cancelled_at      = CASE
                             WHEN EXCLUDED.status = 'cancelled' THEN COALESCE(billing.subscriptions.cancelled_at, now())
                             WHEN EXCLUDED.status = 'active' THEN NULL
                             ELSE billing.subscriptions.cancelled_at
                           END,
       report_frequency  = EXCLUDED.report_frequency,
       is_active         = EXCLUDED.is_active,
       days_remaining    = EXCLUDED.days_remaining
     RETURNING *`,
    [
      userId,
      plan,
      status,
      period,
      options.paymentRowId || null,
      sub.invoiceNo || null,
      toPaise(sub.amountPaid),
      startedAt,
      expiresAt,
      ['off', 'monthly', 'weekly'].includes(sub.reportFrequency) ? sub.reportFrequency : 'off',
      isActive,
      daysRemaining
    ]
  );

  const current = saved.rows[0];
  const planChanged = !previous || previous.plan !== plan || previous.status !== status;
  const expiryMoved =
    !previous ||
    (previous.expires_at ? previous.expires_at.getTime() : 0) !== (expiresAt ? expiresAt.getTime() : 0);

  if (options.reason && (planChanged || expiryMoved || options.paymentRowId || options.forceLog)) {
    await client.query(
      `INSERT INTO billing.subscription_changes (
         user_id, from_plan, to_plan, from_status, to_status, from_expires_at, to_expires_at,
         reason, source, payment_id, amount_paise, metadata
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        userId,
        previous?.plan || null,
        plan,
        previous?.status || null,
        status,
        previous?.expires_at || null,
        expiresAt,
        options.reason,
        options.source || 'system',
        options.paymentRowId || null,
        toPaise(sub.amountPaid),
        json(options.metadata)
      ]
    );
  }

  return { subscription: current, previous, planChanged, expiryMoved, isActive };
};

/** Public wrapper: own transaction, never throws. */
const syncSubscription = async (user, options = {}) =>
  safe('subscription sync', () =>
    postgres.withTransaction(async (client) => {
      await ensureCustomer(client, user);
      return writeSubscription(client, user, options);
    })
  );

/**
 * Records a checkout attempt (Razorpay payment link) plus its first timeline
 * event and audit line. Returns { id, reference_id } or null.
 */
const recordCheckoutSession = async (input) =>
  safe('checkout session', () =>
    postgres.withTransaction(async (client) => {
      const customer = await ensureCustomer(client, input.user);
      const link = input.link || {};

      const { rows } = await client.query(
        `INSERT INTO billing.checkout_sessions (
           reference_id, user_id, provider, provider_mode, provider_link_id, short_url,
           plan, billing_period, amount_paise, currency, status, description,
           callback_url, notes, provider_payload, ip_address, user_agent, expires_at
         ) VALUES ($1,$2,'razorpay',$3,$4,$5,$6,$7,$8,$9,'created',$10,$11,$12,$13,$14,$15,$16)
         ON CONFLICT (reference_id) DO UPDATE SET
           provider_link_id = COALESCE(EXCLUDED.provider_link_id, billing.checkout_sessions.provider_link_id),
           short_url        = COALESCE(EXCLUDED.short_url, billing.checkout_sessions.short_url),
           provider_payload = COALESCE(EXCLUDED.provider_payload, billing.checkout_sessions.provider_payload)
         RETURNING id, reference_id, status`,
        [
          input.referenceId,
          customer.user_id,
          providerMode(),
          link.id || null,
          link.short_url || null,
          input.plan,
          input.period,
          input.amountPaise,
          input.currency || 'INR',
          input.description || null,
          input.callbackUrl || null,
          json(input.notes),
          json(link),
          input.ip || null,
          input.userAgent || null,
          toDate(input.expiresAt)
        ]
      );

      const session = rows[0];

      await client.query(
        `INSERT INTO billing.payment_events
           (checkout_session_id, user_id, event_type, source, status, amount_paise, metadata)
         VALUES ($1,$2,'checkout.created','checkout','created',$3,$4)`,
        [
          session.id,
          customer.user_id,
          input.amountPaise,
          json({ plan: input.plan, period: input.period, referenceId: input.referenceId, linkId: link.id || null })
        ]
      );

      await client.query(
        `INSERT INTO billing.audit_log
           (actor_type, actor_id, action, entity, entity_id, ip_address, user_agent, metadata)
         VALUES ('user',$1,'checkout.created','checkout_session',$2,$3,$4,$5)`,
        [
          customer.user_id,
          String(session.id),
          input.ip || null,
          input.userAgent || null,
          json({ plan: input.plan, period: input.period, amountPaise: input.amountPaise })
        ]
      );

      return session;
    })
  );

/** Marks a checkout session paid/expired/cancelled/failed. */
const markCheckoutSession = async ({ referenceId, linkId, status, paidAt, payload }) =>
  safe('checkout update', async () => {
    if (!referenceId && !linkId) return null;
    const { rows } = await postgres.query(
      `UPDATE billing.checkout_sessions SET
         status           = $1,
         paid_at          = CASE WHEN $1 = 'paid' THEN COALESCE($2::timestamptz, now()) ELSE paid_at END,
         closed_at        = CASE WHEN $1 IN ('expired', 'cancelled', 'failed') THEN now() ELSE closed_at END,
         provider_link_id = COALESCE(provider_link_id, $3),
         provider_payload = COALESCE($4::jsonb, provider_payload)
       WHERE ($5::text IS NOT NULL AND reference_id = $5)
          OR ($3::text IS NOT NULL AND provider_link_id = $3)
       RETURNING id, reference_id, status`,
      [status, toDate(paidAt), linkId || null, json(payload), referenceId || null]
    );
    return rows[0] || null;
  });

/** Appends one timeline row (payment_events). */
const recordEvent = async ({
  paymentRowId = null,
  checkoutSessionId = null,
  userId = null,
  eventType,
  source = 'system',
  status = null,
  amountPaise = null,
  message = null,
  metadata = null,
  occurredAt = null
}) =>
  safe('event', async () => {
    const { rows } = await postgres.query(
      `INSERT INTO billing.payment_events
         (payment_id, checkout_session_id, user_id, event_type, source, status,
          amount_paise, message, metadata, occurred_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10::timestamptz, now()))
       RETURNING id`,
      [
        paymentRowId,
        checkoutSessionId,
        userId,
        eventType,
        source,
        status,
        amountPaise,
        message,
        json(metadata),
        toDate(occurredAt)
      ]
    );

    return rows[0];
  });

/** Appends an audit row (who did what). */
const audit = async ({
  actorType = 'system',
  actorId = null,
  action,
  entity = null,
  entityId = null,
  ip = null,
  userAgent = null,
  metadata = null
}) =>
  safe('audit', async () => {
    await postgres.query(
      `INSERT INTO billing.audit_log
         (actor_type, actor_id, action, entity, entity_id, ip_address, user_agent, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [actorType, actorId, action, entity, entityId, ip, userAgent, json(metadata)]
    );
  });

/**
 * Stores a gateway webhook verbatim before processing. Razorpay retries the same
 * event, so the unique (provider, provider_event_id) key makes replays harmless.
 * When the header is missing we fingerprint the payload instead.
 */
const recordWebhookEvent = async ({
  providerEventId = null,
  eventType,
  signature = null,
  signatureValid = false,
  headers = null,
  payload = null,
  actionTaken = null
}) =>
  safe('webhook event', async () => {
    const fingerprint =
      providerEventId || `sha256:${crypto.createHash('sha256').update(JSON.stringify(payload || {})).digest('hex').slice(0, 40)}`;

    const inserted = await postgres.query(
      `INSERT INTO billing.webhook_events
         (provider, provider_event_id, event_type, signature, signature_valid,
          headers, payload, action_taken)
       VALUES ('razorpay',$1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (provider, provider_event_id) DO NOTHING
       RETURNING id`,
      [fingerprint, eventType, signature, signatureValid, json(headers), json(payload), actionTaken]
    );

    if (inserted.rows[0]) {
      return { id: inserted.rows[0].id, duplicate: false, fingerprint };
    }

    const existing = await postgres.query(
      `SELECT id, processed FROM billing.webhook_events
       WHERE provider = 'razorpay' AND provider_event_id = $1`,
      [fingerprint]
    );

    return {
      id: existing.rows[0]?.id || null,
      duplicate: true,
      processed: Boolean(existing.rows[0]?.processed),
      fingerprint
    };
  });

/** Marks a stored webhook as handled (or records why it was not). */
const markWebhookProcessed = async ({ id = null, fingerprint = null, paymentRowId = null, action = null, error = null }) =>
  safe('webhook update', async () => {
    if (!id && !fingerprint) return null;
    const { rows } = await postgres.query(
      `UPDATE billing.webhook_events SET
         processed     = $1::boolean,
         processed_at  = now(),
         payment_id    = COALESCE($2, payment_id),
         action_taken  = COALESCE($3, action_taken),
         error         = $4
       WHERE ($5::bigint IS NOT NULL AND id = $5)
          OR ($6::text IS NOT NULL AND provider_event_id = $6 AND provider = 'razorpay')
       RETURNING id`,
      [!error, paymentRowId, action, error, id, fingerprint]
    );
    return rows[0] || null;
  });

/**
 * Writes one payment (insert or idempotent update) plus everything that hangs
 * off it — invoice, customer rollup, revenue ledger, subscription mirror and the
 * timeline event — inside a single transaction.
 *
 * Accepts: user (Mongoose doc), plan, period, amountPaise, paymentId, orderId,
 * linkId, referenceId, status, captured, method, methodDetail, paidAt,
 * periodStart, periodEnd, invoiceNo, invoiceSequence, taxPaise, feePaise,
 * seller, planNames, description, notes, providerPayload, source, ip, userAgent,
 * checkoutSessionId.
 */
const recordPayment = async (input) =>
  safe('payment', () =>
    postgres.withTransaction(async (client) => {
      const customer = await ensureCustomer(client, input.user);
      const userId = customer.user_id;
      const status = input.status || 'captured';
      const captured =
        input.captured !== undefined ? Boolean(input.captured) : ['captured', 'authorized'].includes(status);
      const paidAt = toDate(input.paidAt) || (captured ? new Date() : null);
      const amountPaise = Math.round(Number(input.amountPaise || 0));
      const taxPaise =
        input.taxPaise === null || input.taxPaise === undefined ? null : Math.round(Number(input.taxPaise));
      const detail = input.methodDetail || {};
      const names = input.planNames || {};
      const seller = input.seller || {};

      // 1. Which checkout attempt produced this payment?
      let sessionId = input.checkoutSessionId || null;
      if (!sessionId && (input.referenceId || input.linkId)) {
        const found = await client.query(
          `SELECT id FROM billing.checkout_sessions
           WHERE ($1::text IS NOT NULL AND reference_id = $1)
              OR ($2::text IS NOT NULL AND provider_link_id = $2)
           ORDER BY id DESC LIMIT 1`,
          [input.referenceId || null, input.linkId || null]
        );
        sessionId = found.rows[0]?.id || null;
      }

      // 2. Does this payment already exist? (verify + webhook + backfill converge)
      let existing = null;
      if (input.paymentId) {
        const found = await client.query(
          `SELECT id FROM billing.payments WHERE provider = 'razorpay' AND provider_payment_id = $1`,
          [input.paymentId]
        );
        existing = found.rows[0] || null;
      }
      if (!existing && !input.paymentId && (input.referenceId || input.invoiceNo)) {
        const found = await client.query(
          `SELECT id FROM billing.payments
           WHERE user_id = $1
             AND provider_payment_id IS NULL
             AND ($2::text IS NULL OR provider_reference_id = $2)
             AND ($3::text IS NULL OR invoice_no = $3)
           ORDER BY id DESC LIMIT 1`,
          [userId, input.referenceId || null, input.invoiceNo || null]
        );
        existing = found.rows[0] || null;
      }

      const columns = [
        ['user_id', userId],
        ['checkout_session_id', sessionId],
        ['invoice_no', input.invoiceNo || null],
        ['provider_mode', providerMode()],
        ['provider_payment_id', input.paymentId || null],
        ['provider_order_id', input.orderId || null],
        ['provider_link_id', input.linkId || null],
        ['provider_reference_id', input.referenceId || null],
        ['plan', input.plan],
        ['plan_name_en', names.en || null],
        ['plan_name_hi', names.hi || null],
        ['billing_period', input.period === 'yearly' ? 'yearly' : 'monthly'],
        ['amount_paise', amountPaise],
        ['fee_paise', input.feePaise === undefined ? null : input.feePaise],
        ['tax_paise', taxPaise],
        ['currency', input.currency || 'INR'],
        ['status', status],
        ['captured', captured],
        ['international', Boolean(input.international)],
        ['method', input.method || null],
        ['method_detail', json(input.methodDetail)],
        ['card_network', detail.card_network || detail.network || null],
        ['card_type', detail.card_type || detail.type || null],
        ['card_last4', detail.card_last4 || detail.last4 || null],
        ['bank', detail.bank || null],
        ['wallet', detail.wallet || null],
        ['vpa', detail.vpa || null],
        ['upi_transaction_id', detail.upi_transaction_id || null],
        ['bank_rrn', detail.rrn || detail.acquirer_data_rrn || null],
        ['customer_name', input.user?.name || null],
        ['customer_email', input.user?.email ? String(input.user.email).toLowerCase() : null],
        ['customer_phone', input.user?.phone || null],
        ['customer_address', json(input.user?.addressDetails || null)],
        ['customer_ip', input.ip || null],
        ['seller_legal_name', seller.legalName || null],
        ['seller_gstin', seller.gstin || null],
        ['seller_address', seller.address || null],
        ['description', input.description || null],
        ['error_code', input.errorCode || null],
        ['error_description', input.errorDescription || null],
        ['error_source', detail.error_source || null],
        ['error_step', detail.error_step || null],
        ['error_reason', detail.error_reason || null],
        ['paid_at', paidAt],
        ['period_start', toDate(input.periodStart) || paidAt],
        ['period_end', toDate(input.periodEnd)],
        ['source', input.source || 'webhook'],
        ['notes', json(input.notes)],
        ['provider_payload', json(input.providerPayload)],
        ['user_agent', input.userAgent || null]
      ];

      const columnNames = columns.map(([name]) => name);
      const params = columns.map(([, value]) => value);
      const placeholders = columns.map((_, index) => `$${index + 1}`);
      const alwaysOverwrite = new Set(['status', 'captured', 'amount_paise', 'source']);

      let paymentRow;
      if (existing) {
        // Re-index the parameters: user_id and provider_payment_id are identity
        // columns here, and an unreferenced $n makes Postgres fail type inference.
        const updatable = columns.filter(([name]) => name !== 'user_id' && name !== 'provider_payment_id');
        const assignments = updatable.map(([name], index) => {
          const placeholder = `$${index + 1}`;
          return alwaysOverwrite.has(name)
            ? `${name} = ${placeholder}`
            : `${name} = COALESCE(${placeholder}, ${name})`;
        });

        const updated = await client.query(
          `UPDATE billing.payments SET ${assignments.join(', ')}
           WHERE id = $${updatable.length + 1} RETURNING *`,
          [...updatable.map(([, value]) => value), existing.id]
        );
        paymentRow = updated.rows[0];
      } else {
        const inserted = await client.query(
          `INSERT INTO billing.payments (${columnNames.join(', ')})
           VALUES (${placeholders.join(', ')})
           ON CONFLICT (provider, provider_payment_id) DO UPDATE SET
             status       = EXCLUDED.status,
             captured     = EXCLUDED.captured,
             amount_paise = EXCLUDED.amount_paise
           RETURNING *`,
          params
        );
        paymentRow = inserted.rows[0];
      }

      // 3. Timeline event
      await client.query(
        `INSERT INTO billing.payment_events
           (payment_id, checkout_session_id, user_id, event_type, source, status,
            amount_paise, metadata, occurred_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9::timestamptz, now()))`,
        [
          paymentRow.id,
          sessionId,
          userId,
          captured ? 'payment.captured' : `payment.${status}`,
          input.source || 'webhook',
          status,
          amountPaise,
          json({ method: input.method || null, invoiceNo: paymentRow.invoice_no, provider: 'razorpay' }),
          paidAt
        ]
      );

      // 4. Invoice document (only for captured money that has an invoice number)
      let invoiceRow = null;
      if (paymentRow.invoice_no && captured) {
        const totalRupees = amountPaise / PAISE;
        const taxRupees = taxPaise !== null ? taxPaise / PAISE : 0;
        const subtotalRupees = Math.max(0, Math.round((totalRupees - taxRupees) * 100) / 100);
        const sequence = input.invoiceSequence || Number(String(paymentRow.invoice_no).split('/').pop()) || null;

        const insertedInvoice = await client.query(
          `INSERT INTO billing.invoices (
             invoice_no, invoice_sequence, financial_year, payment_id, user_id, issued_at,
             seller_legal_name, seller_gstin, seller_address, seller_email, seller_phone, seller_website,
             buyer_name, buyer_email, buyer_phone, buyer_address,
             plan, plan_name_en, plan_name_hi, billing_period, period_start, period_end, description,
             subtotal, tax_amount, tax_inclusive, total, amount_in_words,
             receipt_token, receipt_url, line_items
           ) VALUES ($1,$2,$3,$4,$5,COALESCE($6::timestamptz, now()),
                     $7,$8,$9,$10,$11,$12,
                     $13,$14,$15,$16,
                     $17,$18,$19,$20,$21,$22,$23,
                     $24,$25,$26,$27,$28,
                     $29,$30,$31)
           ON CONFLICT (invoice_no) DO NOTHING
           RETURNING *`,
          [
            paymentRow.invoice_no,
            sequence,
            financialYear(paymentRow.paid_at || new Date()),
            paymentRow.id,
            userId,
            paymentRow.paid_at,
            seller.legalName || 'CHAKRAVEGA TECHNOLOGIES PRIVATE LIMITED',
            seller.gstin || null,
            seller.address || null,
            seller.email || null,
            seller.phone || null,
            seller.website || null,
            input.user?.name || null,
            input.user?.email ? String(input.user.email).toLowerCase() : null,
            input.user?.phone || null,
            json(input.user?.addressDetails || null),
            paymentRow.plan,
            names.en || null,
            names.hi || null,
            paymentRow.billing_period,
            paymentRow.period_start,
            paymentRow.period_end,
            input.description || `JhariaWatch ${names.en || paymentRow.plan} plan (${paymentRow.billing_period})`,
            subtotalRupees.toFixed(2),
            taxRupees.toFixed(2),
            true,
            totalRupees.toFixed(2),
            input.amountInWords || null,
            input.receiptToken || null,
            input.receiptUrl || null,
            json({
              plan: paymentRow.plan,
              period: paymentRow.billing_period,
              amountPaise,
              taxPaise: taxRupees * PAISE,
              currency: paymentRow.currency
            })
          ]
        );

        invoiceRow = insertedInvoice.rows[0] || null;
        if (!invoiceRow) {
          const found = await client.query('SELECT * FROM billing.invoices WHERE invoice_no = $1', [
            paymentRow.invoice_no
          ]);
          invoiceRow = found.rows[0] || null;
        }
      }

      // 5. Customer rollup (recomputed from the ledger, so it can never drift)
      await client.query(
        `UPDATE billing.customers c SET
           paid_invoice_count   = (
             SELECT COUNT(*) FROM billing.payments p
             WHERE p.user_id = c.user_id
               AND p.status IN ('captured', 'partially_refunded', 'refunded')
           ),
           lifetime_value_paise = COALESCE((
             SELECT SUM(p.amount_paise - p.refunded_paise) FROM billing.payments p
             WHERE p.user_id = c.user_id
               AND p.status IN ('captured', 'partially_refunded', 'refunded')
           ), 0),
           first_payment_at     = (
             SELECT MIN(p.paid_at) FROM billing.payments p
             WHERE p.user_id = c.user_id AND p.paid_at IS NOT NULL
               AND p.status IN ('captured', 'partially_refunded', 'refunded')
           ),
           last_payment_at      = (
             SELECT MAX(p.paid_at) FROM billing.payments p
             WHERE p.user_id = c.user_id AND p.paid_at IS NOT NULL
               AND p.status IN ('captured', 'partially_refunded', 'refunded')
           )
         WHERE c.user_id = $1`,
        [userId]
      );

      // 6. Revenue ledger (rewritten per payment so replays never double count)
      if (captured && paymentRow.paid_at) {
        await client.query(
          `DELETE FROM billing.revenue_ledger
           WHERE payment_id = $1 AND account IN ('revenue', 'gst_output')`,
          [paymentRow.id]
        );

        const taxValue = taxPaise || 0;
        const revenueValue = Math.max(0, amountPaise - taxValue);

        await client.query(
          `INSERT INTO billing.revenue_ledger
             (entry_date, account, direction, amount_paise, currency, user_id,
              payment_id, invoice_no, narration)
           VALUES
             (($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date,
              'revenue', 'credit', $2, $3, $4, $5, $6, $7),
             (($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date,
              'gst_output', 'credit', $8, $3, $4, $5, $6, $9)`,
          [
            paymentRow.paid_at,
            revenueValue,
            paymentRow.currency,
            userId,
            paymentRow.id,
            paymentRow.invoice_no,
            `Plan ${paymentRow.plan} (${paymentRow.billing_period})`,
            taxValue,
            `GST component of ${paymentRow.invoice_no || `payment ${paymentRow.id}`}`
          ]
        );
      }

      // 7. Subscription mirror + plan-change history
      let subscriptionRow = null;
      if (input.user && input.user.subscription) {
        const mirrored = await writeSubscription(client, input.user, {
          source: input.source || 'webhook',
          paymentRowId: paymentRow.id,
          reason: captured ? input.reason || 'purchase' : undefined,
          metadata: { invoiceNo: paymentRow.invoice_no, amountPaise, plan: paymentRow.plan }
        });
        subscriptionRow = mirrored.subscription;
      }

      return { payment: paymentRow, invoice: invoiceRow, subscription: subscriptionRow };
    })
  );

/**
 * Records a refund against a payment and keeps the payment/customer totals in
 * sync. Idempotent on (provider, provider_refund_id).
 */
const recordRefund = async (input) =>
  safe('refund', () =>
    postgres.withTransaction(async (client) => {
      const lookup = await client.query(
        `SELECT * FROM billing.payments
         WHERE ($1::bigint IS NOT NULL AND id = $1)
            OR ($2::text IS NOT NULL AND provider_payment_id = $2)
         ORDER BY id DESC LIMIT 1`,
        [input.paymentRowId || null, input.providerPaymentId || null]
      );

      const payment = lookup.rows[0];
      if (!payment) throw new Error('refund: payment not found');

      const amountPaise = Math.round(Number(input.amountPaise || 0));
      const status = ['pending', 'processed', 'failed'].includes(input.status) ? input.status : 'processed';

      const saved = await client.query(
        `INSERT INTO billing.refunds (
           payment_id, user_id, provider, provider_refund_id, amount_paise, currency,
           status, speed, reason, notes, initiated_by, provider_created_at, processed_at
         ) VALUES ($1,$2,'razorpay',$3,$4,$5,$6,$7,$8,$9,$10,
                   COALESCE($11::timestamptz, now()),
                   CASE WHEN $6 = 'processed' THEN now() END)
         ON CONFLICT (provider, provider_refund_id) DO UPDATE SET
           status       = EXCLUDED.status,
           processed_at = COALESCE(billing.refunds.processed_at, EXCLUDED.processed_at),
           reason       = COALESCE(EXCLUDED.reason, billing.refunds.reason)
         RETURNING *`,
        [
          payment.id,
          payment.user_id,
          input.providerRefundId || null,
          amountPaise,
          input.currency || payment.currency,
          status,
          input.speed === 'optimum' ? 'optimum' : 'normal',
          input.reason || null,
          json(input.notes),
          input.initiatedBy || 'system',
          toDate(input.providerCreatedAt)
        ]
      );

      const refund = saved.rows[0];

      const totals = await client.query(
        `SELECT COALESCE(SUM(amount_paise), 0)::bigint AS refunded
         FROM billing.refunds
         WHERE payment_id = $1 AND status = 'processed'`,
        [payment.id]
      );
      const refunded = Number(totals.rows[0].refunded);
      const nextStatus =
        refunded >= Number(payment.amount_paise)
          ? 'refunded'
          : refunded > 0
            ? 'partially_refunded'
            : payment.status;

      await client.query(
        `UPDATE billing.payments SET refunded_paise = $1, status = $2 WHERE id = $3`,
        [refunded, nextStatus, payment.id]
      );

      await client.query(
        `UPDATE billing.customers c SET
           lifetime_value_paise = COALESCE((
             SELECT SUM(p.amount_paise - p.refunded_paise) FROM billing.payments p
             WHERE p.user_id = c.user_id
               AND p.status IN ('captured', 'partially_refunded', 'refunded')
           ), 0)
         WHERE c.user_id = $1`,
        [payment.user_id]
      );

      if (status === 'processed') {
        await client.query(
          `DELETE FROM billing.revenue_ledger WHERE refund_id = $1 AND account = 'refund'`,
          [refund.id]
        );
        await client.query(
          `INSERT INTO billing.revenue_ledger
             (entry_date, account, direction, amount_paise, currency, user_id,
              payment_id, refund_id, invoice_no, narration, metadata)
           VALUES ((now() AT TIME ZONE 'Asia/Kolkata')::date, 'refund', 'debit', $1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            amountPaise,
            refund.currency,
            payment.user_id,
            payment.id,
            refund.id,
            payment.invoice_no,
            `Refund ${input.providerRefundId || refund.id}${input.reason ? ` — ${input.reason}` : ''}`,
            json({ speed: refund.speed, initiatedBy: refund.initiated_by })
          ]
        );
      }

      await client.query(
        `INSERT INTO billing.payment_events
           (payment_id, user_id, event_type, source, status, amount_paise, message, metadata)
         VALUES ($1,$2,'payment.refunded',$3,$4,$5,$6,$7)`,
        [
          payment.id,
          payment.user_id,
          input.source || 'manual',
          nextStatus,
          amountPaise,
          input.reason || null,
          json({ refundId: refund.id, providerRefundId: input.providerRefundId || null })
        ]
      );

      return {
        refund: {
          id: String(refund.id),
          providerRefundId: refund.provider_refund_id,
          amountInr: rupees(amountPaise),
          status: refund.status,
          speed: refund.speed,
          reason: refund.reason,
          initiatedBy: refund.initiated_by,
          processedAt: refund.processed_at
        },
        paymentStatus: nextStatus,
        refundedInr: rupees(refunded),
        remainingInr: rupees(Math.max(0, Number(payment.amount_paise) - refunded))
      };
    })
  );

/** Records the delivery result of the invoice email. */
const markInvoiceEmail = async ({ invoiceNo, provider = null, messageId = null, error = null, sentAt = null }) =>
  safe('invoice email', async () => {
    if (!invoiceNo) return null;
    const { rows } = await postgres.query(
      `UPDATE billing.invoices SET
         email_sent_at    = CASE WHEN $2::text IS NULL THEN COALESCE($1::timestamptz, now()) ELSE email_sent_at END,
         email_provider   = COALESCE($2, email_provider),
         email_message_id = COALESCE($3, email_message_id),
         email_error      = $4
       WHERE invoice_no = $5
       RETURNING id, email_sent_at`,
      [toDate(sentAt), provider, messageId, error, invoiceNo]
    );
    return rows[0] || null;
  });

// ============================================================================
// Read / reporting layer
// ============================================================================

const rupees = (paise) => Math.round(Number(paise || 0)) / PAISE;

/**
 * Headline numbers for the dashboard: collections today / 7d / 30d / month / FY,
 * refunds, averages, active subscribers and checkout conversion.
 */
const summary = async () =>
  safe('summary', async () => {
    const revenue = await postgres.query(
      `WITH today AS (
         SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS d,
                CASE
                  WHEN EXTRACT(MONTH FROM (now() AT TIME ZONE 'Asia/Kolkata')) >= 4
                    THEN EXTRACT(YEAR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int
                  ELSE EXTRACT(YEAR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int - 1
                END AS fy_start
       ),
       paid AS (
         SELECT (paid_at AT TIME ZONE 'Asia/Kolkata')::date AS day,
                amount_paise, refunded_paise, paid_at
         FROM billing.payments
         WHERE status IN ('captured', 'partially_refunded', 'refunded')
           AND paid_at IS NOT NULL
       )
       SELECT
         COALESCE(SUM(amount_paise) FILTER (WHERE day = t.d), 0)::bigint                    AS today_paise,
         COUNT(*) FILTER (WHERE day = t.d)                                                   AS today_count,
         COALESCE(SUM(amount_paise) FILTER (WHERE day >= t.d - 6), 0)::bigint                AS last7_paise,
         COALESCE(SUM(amount_paise) FILTER (WHERE day >= t.d - 29), 0)::bigint               AS last30_paise,
         COALESCE(SUM(amount_paise) FILTER (
           WHERE date_trunc('month', day) = date_trunc('month', t.d)), 0)::bigint            AS month_paise,
         COALESCE(SUM(amount_paise) FILTER (
           WHERE (EXTRACT(MONTH FROM day) >= 4 AND EXTRACT(YEAR FROM day)::int = t.fy_start)
              OR (EXTRACT(MONTH FROM day) < 4 AND EXTRACT(YEAR FROM day)::int = t.fy_start + 1)
         ), 0)::bigint                                                                       AS financial_year_paise,
         COALESCE(SUM(amount_paise), 0)::bigint                                              AS all_time_paise,
         COALESCE(SUM(refunded_paise), 0)::bigint                                            AS refunded_paise,
         COUNT(*)                                                                            AS paid_count,
         COALESCE(AVG(amount_paise), 0)::bigint                                              AS average_order_paise,
         MAX(paid_at)                                                                        AS last_paid_at
       FROM paid, today t
       GROUP BY t.d, t.fy_start`
    );

    const subscriptions = await postgres.query(
      `SELECT
         COUNT(*) FILTER (WHERE is_active)                                             AS active_paid,
         COUNT(*) FILTER (WHERE is_active AND plan = 'pro')                            AS active_pro,
         COUNT(*) FILTER (WHERE is_active AND plan = 'builder')                        AS active_builder,
         COUNT(*) FILTER (WHERE is_active AND expires_at <= now() + interval '7 days') AS expiring_within_7_days,
         COUNT(*) FILTER (WHERE status = 'cancelled')                                  AS cancelled_total
       FROM billing.subscriptions`
    );

    const funnel = await postgres.query(
      `SELECT
         COUNT(*)                                              AS sessions,
         COUNT(*) FILTER (WHERE status = 'paid')               AS paid_sessions,
         COUNT(*) FILTER (WHERE status = 'failed')             AS failed_sessions,
         COUNT(*) FILTER (WHERE status = 'expired')            AS expired_sessions,
         ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'paid')
               / GREATEST(COUNT(*), 1), 2)                     AS conversion_pct
       FROM billing.checkout_sessions
       WHERE created_at >= now() - interval '30 days'`
    );

    const row = revenue.rows[0] || {};
    const subs = subscriptions.rows[0] || {};
    const funnelRow = funnel.rows[0] || {};

    return {
      currency: 'INR',
      revenue: {
        todayPaise: Number(row.today_paise),
        todayInr: rupees(row.today_paise),
        todayPayments: Number(row.today_count),
        last7DaysInr: rupees(row.last7_paise),
        last30DaysInr: rupees(row.last30_paise),
        monthInr: rupees(row.month_paise),
        financialYearInr: rupees(row.financial_year_paise),
        allTimeInr: rupees(row.all_time_paise),
        refundedInr: rupees(row.refunded_paise),
        paidPayments: Number(row.paid_count),
        averageOrderInr: rupees(row.average_order_paise),
        lastPaymentAt: row.last_paid_at || null
      },
      subscriptions: {
        activePaid: Number(subs.active_paid || 0),
        activePro: Number(subs.active_pro || 0),
        activeBuilder: Number(subs.active_builder || 0),
        expiringWithin7Days: Number(subs.expiring_within_7_days || 0),
        cancelledTotal: Number(subs.cancelled_total || 0)
      },
      checkout: {
        windowDays: 30,
        sessions: Number(funnelRow.sessions || 0),
        paidSessions: Number(funnelRow.paid_sessions || 0),
        failedSessions: Number(funnelRow.failed_sessions || 0),
        expiredSessions: Number(funnelRow.expired_sessions || 0),
        conversionPct: Number(funnelRow.conversion_pct || 0)
      }
    };
  });

/** Shapes a payments row into a compact, API-safe object. */
const mapPayment = (row) => {
  if (!row) return null;
  return {
    id: String(row.id),
    paymentRef: row.payment_ref,
    userId: row.user_id,
    invoiceNo: row.invoice_no,
    provider: row.provider,
    providerMode: row.provider_mode,
    providerPaymentId: row.provider_payment_id,
    providerOrderId: row.provider_order_id,
    providerLinkId: row.provider_link_id,
    providerReferenceId: row.provider_reference_id,
    plan: row.plan,
    planName: { en: row.plan_name_en, hi: row.plan_name_hi },
    period: row.billing_period,
    amountPaise: Number(row.amount_paise),
    amountInr: Number(row.amount),
    feeInr: row.fee_paise === null ? null : rupees(row.fee_paise),
    taxInr: row.tax_paise === null ? null : rupees(row.tax_paise),
    netInr: row.net_paise === null ? null : rupees(row.net_paise),
    refundedInr: rupees(row.refunded_paise),
    currency: row.currency,
    status: row.status,
    captured: row.captured,
    international: row.international,
    method: row.method,
    methodDetail: row.method_detail,
    customer: {
      name: row.customer_name || row.customer_full_name || null,
      email: row.customer_email,
      phone: row.customer_phone
    },
    paidAt: row.paid_at,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    error: row.error_code
      ? { code: row.error_code, description: row.error_description, step: row.error_step, reason: row.error_reason }
      : null,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

/**
 * Paginated payment list with filters used by the admin console and exports.
 * Returns { items, total, totalInr, limit, offset, hasMore }.
 */
const listPayments = async (filters = {}) =>
  safe('list payments', async () => {
    const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 500);
    const offset = Math.max(Number(filters.offset) || 0, 0);
    const params = [];
    const conditions = [];
    const bind = (value) => {
      params.push(value);
      return `$${params.length}`;
    };

    if (filters.status) conditions.push(`p.status = ${bind(String(filters.status))}`);
    if (filters.plan) conditions.push(`p.plan = ${bind(String(filters.plan))}`);
    if (filters.period) conditions.push(`p.billing_period = ${bind(String(filters.period))}`);
    if (filters.mode) conditions.push(`p.provider_mode = ${bind(String(filters.mode))}`);
    if (filters.userId) conditions.push(`p.user_id = ${bind(String(filters.userId))}`);
    if (filters.email) conditions.push(`lower(p.customer_email) = ${bind(String(filters.email).toLowerCase())}`);
    if (filters.from) conditions.push(`p.created_at >= ${bind(toDate(filters.from))}`);
    if (filters.to) conditions.push(`p.created_at < ${bind(toDate(filters.to))}`);
    if (filters.search) {
      const index = bind(`%${String(filters.search).toLowerCase()}%`);
      const exact = bind(String(filters.search));
      conditions.push(
        `(lower(coalesce(p.customer_email, '')) LIKE ${index}
          OR lower(coalesce(p.customer_name, '')) LIKE ${index}
          OR lower(coalesce(p.invoice_no, '')) LIKE ${index}
          OR lower(coalesce(p.provider_payment_id, '')) LIKE ${index}
          OR coalesce(p.provider_reference_id, '') = ${exact}
          OR p.user_id = ${exact})`
      );
    }

    const clause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const totals = await postgres.query(
      `SELECT COUNT(*)::int AS count,
              COALESCE(SUM(p.amount_paise), 0)::bigint AS total_paise,
              COUNT(*) FILTER (WHERE p.status IN ('captured', 'partially_refunded', 'refunded'))::int AS paid_count
       FROM billing.payments p ${clause}`,
      params
    );

    const rows = await postgres.query(
      `SELECT p.*, c.full_name AS customer_full_name
       FROM billing.payments p
       LEFT JOIN billing.customers c ON c.user_id = p.user_id
       ${clause}
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ${bind(limit)} OFFSET ${bind(offset)}`,
      params
    );

    const total = Number(totals.rows[0]?.count || 0);
    return {
      items: rows.rows.map(mapPayment),
      total,
      paidCount: Number(totals.rows[0]?.paid_count || 0),
      totalInr: rupees(totals.rows[0]?.total_paise),
      limit,
      offset,
      hasMore: offset + rows.rows.length < total
    };
  });

/**
 * One payment with its invoice, refunds and full timeline. `reference` accepts
 * the payment UUID, numeric id, invoice number, Razorpay payment id or the
 * checkout reference id.
 */
const getPayment = async (reference) =>
  safe('payment detail', async () => {
    const value = String(reference || '').trim();
    if (!value) return null;

    const asUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
    const asId = /^\d+$/.test(value) ? Number(value) : null;

    const { rows } = await postgres.query(
      `SELECT p.*, c.full_name AS customer_full_name
       FROM billing.payments p
       LEFT JOIN billing.customers c ON c.user_id = p.user_id
       WHERE ($1::uuid IS NOT NULL AND p.payment_ref = $1)
          OR ($2::bigint IS NOT NULL AND p.id = $2)
          OR p.provider_payment_id = $3
          OR p.invoice_no = $3
          OR p.provider_reference_id = $3
       ORDER BY p.id DESC
       LIMIT 1`,
      [asUuid, asId, value]
    );

    const payment = rows[0];
    if (!payment) return null;

    const [invoice, refunds, events] = await Promise.all([
      postgres.query('SELECT * FROM billing.invoices WHERE payment_id = $1 ORDER BY id DESC LIMIT 1', [payment.id]),
      postgres.query('SELECT * FROM billing.refunds WHERE payment_id = $1 ORDER BY id DESC', [payment.id]),
      postgres.query(
        `SELECT id, event_type, source, status, amount_paise, message, metadata, occurred_at
         FROM billing.payment_events WHERE payment_id = $1
         ORDER BY occurred_at DESC, id DESC LIMIT 50`,
        [payment.id]
      )
    ]);

    return {
      payment: mapPayment(payment),
      invoice: invoice.rows[0] || null,
      refunds: refunds.rows.map((row) => ({
        id: String(row.id),
        providerRefundId: row.provider_refund_id,
        amountInr: rupees(row.amount_paise),
        status: row.status,
        speed: row.speed,
        reason: row.reason,
        processedAt: row.processed_at,
        createdAt: row.created_at
      })),
      events: events.rows.map((row) => ({
        eventType: row.event_type,
        source: row.source,
        status: row.status,
        amountInr: row.amount_paise === null ? null : rupees(row.amount_paise),
        message: row.message,
        metadata: row.metadata,
        occurredAt: row.occurred_at
      }))
    };
  });

/** The signed-in user's own payment history (Postgres view of it). */
const userPayments = async (userId, options = {}) =>
  listPayments({ userId: String(userId), limit: options.limit || 100, offset: options.offset || 0 });

/** One invoice document plus the payment it belongs to. */
const getInvoice = async (invoiceNo) =>
  safe('invoice detail', async () => {
    const value = String(invoiceNo || '').trim();
    if (!value) return null;
    const { rows } = await postgres.query(
      `SELECT i.*,
              p.payment_ref, p.provider_payment_id, p.provider_mode, p.method, p.status AS payment_status,
              p.amount_paise, p.paid_at, p.provider_reference_id
       FROM billing.invoices i
       JOIN billing.payments p ON p.id = i.payment_id
       WHERE i.invoice_no = $1
       LIMIT 1`,
      [value]
    );
    const invoice = rows[0];
    if (!invoice) return null;
    const refunds = await postgres.query(
      'SELECT amount_paise, status, reason, processed_at FROM billing.refunds WHERE payment_id = $1 ORDER BY id DESC',
      [invoice.payment_id]
    );
    return {
      invoice: {
        ...invoice,
        subtotal: Number(invoice.subtotal),
        tax_amount: Number(invoice.tax_amount),
        total: Number(invoice.total),
        amount_paise: Number(invoice.amount_paise)
      },
      refunds: refunds.rows.map((row) => ({ ...row, amountInr: rupees(row.amount_paise) }))
    };
  });

// ----------------------------------------------------------------------------
// Reporting views — thin wrappers so routes stay dumb
// ----------------------------------------------------------------------------

const revenueDaily = async ({ days = 30 } = {}) =>
  safe('revenue daily', async () => {
    const window = Math.min(Math.max(Number(days) || 30, 1), 365);
    const { rows } = await postgres.query(
      `SELECT * FROM billing.v_revenue_daily
       WHERE day >= (now() AT TIME ZONE 'Asia/Kolkata')::date - $1::int
       ORDER BY day DESC`,
      [window]
    );
    return rows.map((row) => ({
      day: row.day,
      paymentCount: Number(row.payment_count),
      uniqueCustomers: Number(row.unique_customers),
      grossInr: Number(row.gross_inr),
      refundedInr: rupees(row.refunded_paise),
      netInr: rupees(row.net_paise),
      averageOrderInr: Number(row.average_order_inr)
    }));
  });

const revenueMonthly = async ({ months = 12 } = {}) =>
  safe('revenue monthly', async () => {
    const window = Math.min(Math.max(Number(months) || 12, 1), 60);
    const { rows } = await postgres.query(
      `SELECT * FROM billing.v_revenue_monthly
       WHERE month >= date_trunc('month', (now() AT TIME ZONE 'Asia/Kolkata')::date) - ($1::int * interval '1 month')
       ORDER BY month DESC`,
      [window - 1]
    );
    return rows.map((row) => ({
      month: row.month,
      paymentCount: Number(row.payment_count),
      uniqueCustomers: Number(row.unique_customers),
      grossInr: Number(row.gross_inr),
      refundedInr: rupees(row.refunded_paise),
      netInr: rupees(row.net_paise)
    }));
  });

const planPerformance = async () =>
  safe('plan performance', async () => {
    const { rows } = await postgres.query('SELECT * FROM billing.v_plan_performance');
    return rows.map((row) => ({
      plan: row.plan,
      period: row.billing_period,
      paymentCount: Number(row.payment_count),
      uniqueCustomers: Number(row.unique_customers),
      grossInr: Number(row.gross_inr),
      averageOrderInr: Number(row.average_order_inr),
      firstPaymentAt: row.first_payment_at,
      lastPaymentAt: row.last_payment_at
    }));
  });

const paymentMethods = async () =>
  safe('payment methods', async () => {
    const { rows } = await postgres.query('SELECT * FROM billing.v_payment_methods');
    return rows.map((row) => ({
      method: row.method,
      instrument: row.instrument,
      paymentCount: Number(row.payment_count),
      grossInr: Number(row.gross_inr)
    }));
  });

const topCustomers = async ({ limit = 20 } = {}) =>
  safe('top customers', async () => {
    const take = Math.min(Math.max(Number(limit) || 20, 1), 200);
    const { rows } = await postgres.query('SELECT * FROM billing.v_top_customers LIMIT $1', [take]);
    return rows.map((row) => ({
      userId: row.user_id,
      email: row.email,
      name: row.full_name,
      phone: row.phone,
      paidPayments: Number(row.paid_payments),
      lifetimeGrossInr: Number(row.lifetime_gross_inr),
      firstPaidAt: row.first_paid_at,
      lastPaidAt: row.last_paid_at
    }));
  });

const activeSubscriptions = async ({ limit = 100 } = {}) =>
  safe('active subscriptions', async () => {
    const take = Math.min(Math.max(Number(limit) || 100, 1), 500);
    const { rows } = await postgres.query(
      'SELECT * FROM billing.v_active_subscriptions ORDER BY expires_at ASC LIMIT $1',
      [take]
    );
    return rows.map((row) => ({
      userId: row.user_id,
      email: row.email,
      name: row.full_name,
      phone: row.phone,
      plan: row.plan,
      status: row.status,
      period: row.billing_period,
      startedAt: row.started_at,
      expiresAt: row.expires_at,
      amountPaidInr: rupees(row.amount_paid_paise),
      reportFrequency: row.report_frequency,
      daysLeft: row.days_left
    }));
  });

const checkoutFunnel = async ({ days = 30 } = {}) =>
  safe('checkout funnel', async () => {
    const window = Math.min(Math.max(Number(days) || 30, 1), 365);
    const { rows } = await postgres.query(
      `SELECT * FROM billing.v_checkout_funnel
       WHERE day >= (now() AT TIME ZONE 'Asia/Kolkata')::date - $1::int
       ORDER BY day DESC`,
      [window]
    );
    return rows.map((row) => ({
      day: row.day,
      plan: row.plan,
      period: row.billing_period,
      sessions: Number(row.sessions),
      paid: Number(row.paid_sessions),
      failed: Number(row.failed_sessions),
      expired: Number(row.expired_sessions),
      cancelled: Number(row.cancelled_sessions),
      conversionPct: Number(row.conversion_pct),
      collectedInr: rupees(row.collected_paise)
    }));
  });

const gstSummary = async () =>
  safe('gst summary', async () => {
    const { rows } = await postgres.query('SELECT * FROM billing.v_gst_summary ORDER BY month DESC LIMIT 36');
    return rows.map((row) => ({
      financialYear: row.financial_year,
      month: row.month,
      invoiceCount: Number(row.invoice_count),
      taxableValue: Number(row.taxable_value),
      taxCollected: Number(row.tax_collected),
      totalInvoiced: Number(row.total_invoiced),
      totalLive: Number(row.total_live)
    }));
  });

/** Plan change history for one user (or everyone, when userId is omitted). */
const subscriptionHistory = async (userId = null, { limit = 50 } = {}) =>
  safe('subscription history', async () => {
    const take = Math.min(Math.max(Number(limit) || 50, 1), 500);
    const { rows } = await postgres.query(
      `SELECT sc.*, c.email, c.full_name
       FROM billing.subscription_changes sc
       LEFT JOIN billing.customers c ON c.user_id = sc.user_id
       WHERE ($1::text IS NULL OR sc.user_id = $1)
       ORDER BY sc.effective_at DESC, sc.id DESC
       LIMIT $2`,
      [userId ? String(userId) : null, take]
    );
    return rows.map((row) => ({
      userId: row.user_id,
      email: row.email,
      name: row.full_name,
      fromPlan: row.from_plan,
      toPlan: row.to_plan,
      fromStatus: row.from_status,
      toStatus: row.to_status,
      reason: row.reason,
      source: row.source,
      amountInr: row.amount_paise === null ? null : rupees(row.amount_paise),
      effectiveAt: row.effective_at
    }));
  });

/** Recent gateway deliveries — the first place to look when a payment is stuck. */
const recentWebhooks = async ({ limit = 50, onlyUnprocessed = false } = {}) =>
  safe('webhooks', async () => {
    const take = Math.min(Math.max(Number(limit) || 50, 1), 500);
    const { rows } = await postgres.query(
      `SELECT id, provider_event_id, event_type, signature_valid, processed, processed_at,
              action_taken, error, payment_id, received_at
       FROM billing.webhook_events
       WHERE ($1::boolean = false OR processed = false)
       ORDER BY received_at DESC, id DESC
       LIMIT $2`,
      [Boolean(onlyUnprocessed), take]
    );
    return rows.map((row) => ({
      id: String(row.id),
      providerEventId: row.provider_event_id,
      eventType: row.event_type,
      signatureValid: row.signature_valid,
      processed: row.processed,
      processedAt: row.processed_at,
      actionTaken: row.action_taken,
      error: row.error,
      paymentRowId: row.payment_id ? String(row.payment_id) : null,
      receivedAt: row.received_at
    }));
  });

/** Ledger totals per account — should always reconcile with the payments table. */
const ledgerTotals = async () =>
  safe('ledger totals', async () => {
    const { rows } = await postgres.query(
      `SELECT account,
              direction,
              COUNT(*)::int              AS entries,
              SUM(amount_paise)::bigint  AS amount_paise
       FROM billing.revenue_ledger
       GROUP BY account, direction
       ORDER BY account, direction`
    );
    return rows.map((row) => ({
      account: row.account,
      direction: row.direction,
      entries: Number(row.entries),
      amountInr: rupees(row.amount_paise)
    }));
  });

/** Table sizes + row counts + schema version, for /api/billing/health. */
const healthStats = async () =>
  safe('health stats', async () => {
    const { rows } = await postgres.query(
      `SELECT
         (SELECT COUNT(*)::int FROM billing.customers)                                  AS customers,
         (SELECT COUNT(*)::int FROM billing.checkout_sessions)                          AS checkout_sessions,
         (SELECT COUNT(*)::int FROM billing.payments)                                   AS payments,
         (SELECT COUNT(*)::int FROM billing.payments
           WHERE status IN ('captured', 'partially_refunded', 'refunded'))              AS paid_payments,
         (SELECT COUNT(*)::int FROM billing.invoices)                                   AS invoices,
         (SELECT COUNT(*)::int FROM billing.refunds)                                    AS refunds,
         (SELECT COUNT(*)::int FROM billing.webhook_events)                             AS webhook_events,
         (SELECT COUNT(*)::int FROM billing.webhook_events WHERE processed = false)     AS webhook_backlog,
         (SELECT COUNT(*)::int FROM billing.payment_events)                             AS payment_events,
         (SELECT MAX(paid_at) FROM billing.payments)                                    AS last_payment_at,
         (SELECT version FROM billing.schema_migrations ORDER BY applied_at DESC LIMIT 1) AS schema_version,
         pg_size_pretty(pg_database_size(current_database()))                           AS database_size`
    );
    return rows[0];
  });

/** Counts used to prove that the Mirror and Mongo agree after a backfill. */
const counts = async () =>
  safe('counts', async () => {
    const { rows } = await postgres.query(
      `SELECT
         (SELECT COUNT(*)::int FROM billing.customers)  AS customers,
         (SELECT COUNT(*)::int FROM billing.payments)   AS payments,
         (SELECT COUNT(*)::int FROM billing.invoices)   AS invoices,
         (SELECT COALESCE(SUM(amount_paise), 0)::bigint FROM billing.payments
           WHERE status IN ('captured', 'partially_refunded', 'refunded')) AS paid_paise`
    );
    return {
      customers: Number(rows[0].customers),
      payments: Number(rows[0].payments),
      invoices: Number(rows[0].invoices),
      paidInr: rupees(rows[0].paid_paise)
    };
  });

module.exports = {
  // infrastructure
  isEnabled,
  safe,
  providerMode,
  financialYear,
  toPaise,
  toDate,
  json,

  // writes
  ensureCustomer,
  syncSubscription,
  recordCheckoutSession,
  markCheckoutSession,
  recordPayment,
  recordRefund,
  recordEvent,
  recordWebhookEvent,
  markWebhookProcessed,
  markInvoiceEmail,
  audit,

  // reads
  summary,
  listPayments,
  getPayment,
  getInvoice,
  userPayments,
  subscriptionHistory,
  recentWebhooks,
  ledgerTotals,
  healthStats,
  counts,
  revenueDaily,
  revenueMonthly,
  planPerformance,
  paymentMethods,
  topCustomers,
  activeSubscriptions,
  checkoutFunnel,
  gstSummary
};

