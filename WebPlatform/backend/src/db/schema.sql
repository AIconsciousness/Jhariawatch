-- ============================================================================
-- JhariaWatch — billing schema (Neon PostgreSQL)
--
-- MongoDB stays the source of truth for the application (users, risk zones,
-- reports, the `subscription.payments[]` list the apps read).
-- This schema is the detailed, tabular, production-grade finance record:
-- every checkout attempt, payment, invoice, refund, webhook delivery,
-- subscription change and revenue line, with the full column detail a real
-- payments ledger needs (provider ids, gateway response, tax split, method
-- detail, period coverage, audit trail).
--
-- Apply with:  npm run db:migrate      (uses DATABASE_URL_UNPOOLED)
-- Backfill:    npm run db:backfill     (copies Mongo history into Postgres)
--
-- The file is idempotent — every object uses IF NOT EXISTS, so it can be
-- re-applied safely on every deploy.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS billing;

COMMENT ON SCHEMA billing IS
  'JhariaWatch payments, invoices, refunds, webhook deliveries and revenue ledger (Neon PostgreSQL)';

CREATE OR REPLACE FUNCTION billing.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION billing.touch_updated_at() IS
  'Keeps updated_at honest on every mutable billing row';

-- ----------------------------------------------------------------------------
-- Schema version bookkeeping
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.schema_migrations (
  version     TEXT PRIMARY KEY,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  note        TEXT
);

-- ----------------------------------------------------------------------------
-- 1. customers — billing identity of every paying user (mirrors Mongo User)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.customers (
  id                    BIGSERIAL PRIMARY KEY,
  user_id               TEXT        NOT NULL UNIQUE,           -- Mongo User._id
  email                 TEXT        NOT NULL,
  full_name             TEXT,
  phone                 TEXT,
  preferred_language    VARCHAR(8),
  occupation            TEXT,
  organization          TEXT,
  country_code          VARCHAR(2)  NOT NULL DEFAULT 'IN',
  state                 TEXT        NOT NULL DEFAULT 'Jharkhand',
  address_area          TEXT,
  address_street        TEXT,
  address_landmark      TEXT,
  address_pincode       VARCHAR(10),
  nearby_mining_site    TEXT,
  address_json          JSONB,
  razorpay_customer_id  TEXT,
  first_payment_at      TIMESTAMPTZ,
  last_payment_at       TIMESTAMPTZ,
  lifetime_value_paise  BIGINT      NOT NULL DEFAULT 0,
  paid_invoice_count    INTEGER     NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE  billing.customers IS
  'One row per app user who has ever started a payment; billing-identity snapshot used on invoices';
COMMENT ON COLUMN billing.customers.user_id IS
  'MongoDB User._id — the join key between the app and the finance ledger';
COMMENT ON COLUMN billing.customers.lifetime_value_paise IS
  'Captured payments minus refunds, in paise';
COMMENT ON COLUMN billing.customers.address_json IS
  'Full address blob as stored in the app (area/street/landmark/pincode/mining site)';

CREATE UNIQUE INDEX IF NOT EXISTS customers_email_lower_key
  ON billing.customers (lower(email));
CREATE INDEX IF NOT EXISTS customers_phone_idx
  ON billing.customers (phone);
CREATE INDEX IF NOT EXISTS customers_created_at_idx
  ON billing.customers (created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. checkout_sessions — every Razorpay payment-link attempt (the funnel)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.checkout_sessions (
  id                BIGSERIAL PRIMARY KEY,
  reference_id      TEXT        NOT NULL UNIQUE,               -- JW-<ts>-<rand>
  user_id           TEXT        NOT NULL
                    REFERENCES billing.customers (user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  provider          TEXT        NOT NULL DEFAULT 'razorpay',
  provider_mode     TEXT        NOT NULL DEFAULT 'test'
                    CHECK (provider_mode IN ('test', 'live')),
  provider_link_id  TEXT,
  short_url         TEXT,
  plan              TEXT        NOT NULL CHECK (plan IN ('pro', 'builder')),
  billing_period    TEXT        NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),
  amount_paise      BIGINT      NOT NULL CHECK (amount_paise >= 0),
  currency          VARCHAR(3)  NOT NULL DEFAULT 'INR',
  status            TEXT        NOT NULL DEFAULT 'created'
                    CHECK (status IN ('created', 'paid', 'expired', 'cancelled', 'failed')),
  description       TEXT,
  callback_url      TEXT,
  notes             JSONB,
  provider_payload  JSONB,
  ip_address        INET,
  user_agent        TEXT,
  expires_at        TIMESTAMPTZ,
  paid_at           TIMESTAMPTZ,
  closed_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE  billing.checkout_sessions IS
  'One row per checkout attempt (Razorpay payment link). Powers conversion reporting and traces a payment back to the click that created it';
COMMENT ON COLUMN billing.checkout_sessions.reference_id IS
  'reference_id sent to Razorpay and echoed back on the payment — the trace id across all systems';
COMMENT ON COLUMN billing.checkout_sessions.provider_payload IS
  'Raw payment-link object returned by Razorpay';

CREATE UNIQUE INDEX IF NOT EXISTS checkout_sessions_link_key
  ON billing.checkout_sessions (provider, provider_link_id)
  WHERE provider_link_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS checkout_sessions_user_idx
  ON billing.checkout_sessions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS checkout_sessions_status_idx
  ON billing.checkout_sessions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS checkout_sessions_plan_idx
  ON billing.checkout_sessions (plan, billing_period, created_at DESC);
CREATE INDEX IF NOT EXISTS checkout_sessions_open_idx
  ON billing.checkout_sessions (created_at DESC)
  WHERE status IN ('created', 'failed');

-- ----------------------------------------------------------------------------
-- 3. payments — one row per payment attempt, with gateway detail
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.payments (
  id                    BIGSERIAL     PRIMARY KEY,
  payment_ref           UUID          NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  user_id               TEXT          NOT NULL
                        REFERENCES billing.customers (user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  checkout_session_id   BIGINT        REFERENCES billing.checkout_sessions (id) ON DELETE SET NULL,
  invoice_no            TEXT          UNIQUE,

  provider              TEXT          NOT NULL DEFAULT 'razorpay',
  provider_mode         TEXT          NOT NULL DEFAULT 'test'
                        CHECK (provider_mode IN ('test', 'live')),
  provider_payment_id   TEXT,
  provider_order_id     TEXT,
  provider_link_id      TEXT,
  provider_reference_id TEXT,
  provider_signature    TEXT,

  plan                  TEXT          NOT NULL CHECK (plan IN ('pro', 'builder')),
  plan_name_en          TEXT,
  plan_name_hi          TEXT,
  billing_period        TEXT          NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),

  amount_paise          BIGINT        NOT NULL CHECK (amount_paise >= 0),
  amount                NUMERIC(12, 2) GENERATED ALWAYS AS (amount_paise::numeric / 100) STORED,
  fee_paise             BIGINT,
  tax_paise             BIGINT,
  net_paise             BIGINT GENERATED ALWAYS AS
                        (amount_paise - COALESCE(fee_paise, 0) - COALESCE(tax_paise, 0)) STORED,
  refunded_paise        BIGINT        NOT NULL DEFAULT 0,
  currency              VARCHAR(3)    NOT NULL DEFAULT 'INR',

  status                TEXT          NOT NULL DEFAULT 'captured'
                        CHECK (status IN ('created', 'authorized', 'captured', 'failed',
                                          'refunded', 'partially_refunded', 'expired')),
  captured              BOOLEAN       NOT NULL DEFAULT false,
  international         BOOLEAN       NOT NULL DEFAULT false,

  method                TEXT,
  method_detail         JSONB,
  card_network          TEXT,
  card_type             TEXT,
  card_last4            VARCHAR(4),
  bank                  TEXT,
  wallet                TEXT,
  vpa                   TEXT,
  upi_transaction_id    TEXT,
  bank_rrn              TEXT,

  customer_name         TEXT,
  customer_email        TEXT,
  customer_phone        TEXT,
  customer_address      JSONB,
  customer_ip           INET,

  seller_legal_name     TEXT,
  seller_gstin          TEXT,
  seller_address        TEXT,

  description           TEXT,
  error_code            TEXT,
  error_description     TEXT,
  error_source          TEXT,
  error_step            TEXT,
  error_reason          TEXT,

  paid_at               TIMESTAMPTZ,
  period_start          TIMESTAMPTZ,
  period_end            TIMESTAMPTZ,

  source                TEXT          NOT NULL DEFAULT 'webhook'
                        CHECK (source IN ('checkout', 'verify', 'webhook', 'admin_sync', 'manual')),
  notes                 JSONB,
  provider_payload      JSONB,
  user_agent            TEXT,
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),

  CONSTRAINT payments_provider_payment_key UNIQUE (provider, provider_payment_id)
);

COMMENT ON TABLE  billing.payments IS
  'One row per payment attempt: succeeded, failed, refunded or abandoned. Source of truth for money movement';
COMMENT ON COLUMN billing.payments.payment_ref IS
  'Stable public identifier (UUID) safe to expose in admin tooling and exports';
COMMENT ON COLUMN billing.payments.amount_paise IS
  'Amount in paise exactly as charged — integers avoid floating point on money';
COMMENT ON COLUMN billing.payments.amount IS
  'Readable rupee value derived from amount_paise (generated column)';
COMMENT ON COLUMN billing.payments.net_paise IS
  'Amount left after gateway fee and tax (generated column)';
COMMENT ON COLUMN billing.payments.provider_reference_id IS
  'Razorpay reference_id created at checkout (JW-...) — links a payment to its checkout session';
COMMENT ON COLUMN billing.payments.method_detail IS
  'Raw instrument detail from the gateway (card network/last4, bank, wallet, vpa)';
COMMENT ON COLUMN billing.payments.customer_address IS
  'Address snapshot at payment time, so an old invoice never changes when a user edits their profile';
COMMENT ON COLUMN billing.payments.source IS
  'Which code path wrote the row: checkout, verify (app callback), webhook (server-to-server), admin_sync, manual';

CREATE INDEX IF NOT EXISTS payments_user_idx
  ON billing.payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_status_idx
  ON billing.payments (status, paid_at DESC);
CREATE INDEX IF NOT EXISTS payments_paid_at_idx
  ON billing.payments (paid_at DESC);
CREATE INDEX IF NOT EXISTS payments_plan_idx
  ON billing.payments (plan, billing_period, paid_at DESC);
CREATE INDEX IF NOT EXISTS payments_link_idx
  ON billing.payments (provider_link_id);
CREATE INDEX IF NOT EXISTS payments_reference_idx
  ON billing.payments (provider_reference_id);
CREATE INDEX IF NOT EXISTS payments_email_lower_idx
  ON billing.payments (lower(customer_email));
CREATE INDEX IF NOT EXISTS payments_mode_idx
  ON billing.payments (provider_mode, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. invoices — the GST-style document issued for every captured payment
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.invoices (
  id                 BIGSERIAL      PRIMARY KEY,
  invoice_no         TEXT           NOT NULL UNIQUE,           -- JW/2026-27/0007
  invoice_sequence   INTEGER,
  financial_year     VARCHAR(7)     NOT NULL,                  -- 2026-27
  payment_id         BIGINT         NOT NULL
                     REFERENCES billing.payments (id) ON DELETE RESTRICT,
  user_id            TEXT           NOT NULL
                     REFERENCES billing.customers (user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  issued_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),

  seller_legal_name  TEXT           NOT NULL,
  seller_gstin       TEXT,
  seller_address     TEXT,
  seller_email       TEXT,
  seller_phone       TEXT,
  seller_website     TEXT,

  buyer_name         TEXT,
  buyer_email        TEXT,
  buyer_phone        TEXT,
  buyer_address      JSONB,
  buyer_gstin        TEXT,
  place_of_supply    TEXT           NOT NULL DEFAULT 'Jharkhand (20)',

  plan               TEXT           NOT NULL CHECK (plan IN ('pro', 'builder')),
  plan_name_en       TEXT,
  plan_name_hi       TEXT,
  billing_period     TEXT           NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),
  period_start       TIMESTAMPTZ,
  period_end         TIMESTAMPTZ,
  description        TEXT,

  currency           VARCHAR(3)     NOT NULL DEFAULT 'INR',
  subtotal           NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount           NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_rate           NUMERIC(5, 2)  NOT NULL DEFAULT 18,
  tax_amount         NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_inclusive      BOOLEAN        NOT NULL DEFAULT true,
  total              NUMERIC(12, 2) NOT NULL,
  amount_in_words    TEXT,

  status             TEXT           NOT NULL DEFAULT 'issued'
                     CHECK (status IN ('issued', 'void', 'cancelled')),
  voided_at          TIMESTAMPTZ,
  void_reason        TEXT,

  receipt_token      TEXT,
  receipt_url        TEXT,
  pdf_url            TEXT,

  email_sent_at      TIMESTAMPTZ,
  email_provider     TEXT,
  email_message_id   TEXT,
  email_error        TEXT,

  line_items         JSONB,
  created_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ    NOT NULL DEFAULT now()
);

COMMENT ON TABLE  billing.invoices IS
  'Immutable invoice document per captured payment (sequential per Indian financial year)';
COMMENT ON COLUMN billing.invoices.invoice_sequence IS
  'Numeric part of the invoice number, used for gap detection in audits';
COMMENT ON COLUMN billing.invoices.subtotal IS
  'Amount before tax. When tax_inclusive is true this is total minus tax';
COMMENT ON COLUMN billing.invoices.receipt_token IS
  'HMAC capability token used by the login-free receipt URL';

CREATE INDEX IF NOT EXISTS invoices_user_idx
  ON billing.invoices (user_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS invoices_fy_idx
  ON billing.invoices (financial_year, invoice_sequence);
CREATE INDEX IF NOT EXISTS invoices_issued_idx
  ON billing.invoices (issued_at DESC);
CREATE INDEX IF NOT EXISTS invoices_payment_idx
  ON billing.invoices (payment_id);

-- ----------------------------------------------------------------------------
-- 5. payment_events — append-only timeline of everything that happened
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.payment_events (
  id                  BIGSERIAL      PRIMARY KEY,
  payment_id          BIGINT         REFERENCES billing.payments (id) ON DELETE CASCADE,
  checkout_session_id BIGINT         REFERENCES billing.checkout_sessions (id) ON DELETE SET NULL,
  user_id             TEXT,
  event_type          TEXT           NOT NULL,   -- checkout.created, payment.captured, invoice.emailed, ...
  source              TEXT           NOT NULL
                      CHECK (source IN ('checkout', 'verify', 'webhook', 'admin_sync', 'manual', 'system')),
  status              TEXT,                      -- resulting payment/subscription status
  amount_paise        BIGINT,
  message             TEXT,
  metadata            JSONB,
  occurred_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT now()
);

COMMENT ON TABLE billing.payment_events IS
  'Append-only timeline: every state change of a payment or checkout, with who/what caused it';

CREATE INDEX IF NOT EXISTS payment_events_payment_idx
  ON billing.payment_events (payment_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS payment_events_user_idx
  ON billing.payment_events (user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS payment_events_type_idx
  ON billing.payment_events (event_type, occurred_at DESC);

-- ----------------------------------------------------------------------------
-- 6. webhook_events — raw gateway deliveries, deduplicated by event id
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.webhook_events (
  id                BIGSERIAL     PRIMARY KEY,
  provider          TEXT          NOT NULL DEFAULT 'razorpay',
  provider_event_id TEXT,                                    -- x-razorpay-event-id
  event_type        TEXT          NOT NULL,
  signature         TEXT,
  signature_valid   BOOLEAN       NOT NULL DEFAULT false,
  headers           JSONB,
  payload           JSONB,
  payment_id        BIGINT        REFERENCES billing.payments (id) ON DELETE SET NULL,
  processed         BOOLEAN       NOT NULL DEFAULT false,
  processed_at      TIMESTAMPTZ,
  action_taken      TEXT,
  error             TEXT,
  received_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT webhook_events_provider_event_key UNIQUE (provider, provider_event_id)
);

COMMENT ON TABLE billing.webhook_events IS
  'Every gateway webhook delivery, stored verbatim before processing so a failure can always be replayed';

CREATE INDEX IF NOT EXISTS webhook_events_type_idx
  ON billing.webhook_events (event_type, received_at DESC);
CREATE INDEX IF NOT EXISTS webhook_events_unprocessed_idx
  ON billing.webhook_events (received_at DESC)
  WHERE processed = false;

-- ----------------------------------------------------------------------------
-- 7. refunds — money returned to a customer
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.refunds (
  id                 BIGSERIAL      PRIMARY KEY,
  payment_id         BIGINT         NOT NULL
                     REFERENCES billing.payments (id) ON DELETE RESTRICT,
  user_id            TEXT           NOT NULL,
  provider           TEXT           NOT NULL DEFAULT 'razorpay',
  provider_refund_id TEXT,
  amount_paise       BIGINT         NOT NULL CHECK (amount_paise > 0),
  currency           VARCHAR(3)     NOT NULL DEFAULT 'INR',
  status             TEXT           NOT NULL DEFAULT 'processed'
                     CHECK (status IN ('pending', 'processed', 'failed')),
  speed              TEXT           NOT NULL DEFAULT 'normal'
                     CHECK (speed IN ('normal', 'optimum')),
  reason             TEXT,
  notes              JSONB,
  initiated_by       TEXT,                       -- admin email / 'system'
  provider_created_at TIMESTAMPTZ,
  processed_at       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CONSTRAINT refunds_provider_refund_key UNIQUE (provider, provider_refund_id)
);

COMMENT ON TABLE billing.refunds IS
  'Refunds issued against a payment; payment.refunded_paise is kept in sync from this table';

CREATE INDEX IF NOT EXISTS refunds_payment_idx
  ON billing.refunds (payment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS refunds_user_idx
  ON billing.refunds (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. subscriptions — current plan state mirror (fast SQL reporting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.subscriptions (
  id                 BIGSERIAL      PRIMARY KEY,
  user_id            TEXT           NOT NULL UNIQUE
                     REFERENCES billing.customers (user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  plan               TEXT           NOT NULL DEFAULT 'free'
                     CHECK (plan IN ('free', 'pro', 'builder')),
  status             TEXT           NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active', 'pending', 'cancelled', 'expired')),
  billing_period     TEXT           NOT NULL DEFAULT 'monthly'
                     CHECK (billing_period IN ('monthly', 'yearly')),
  provider           TEXT           NOT NULL DEFAULT 'razorpay',
  payment_id         BIGINT         REFERENCES billing.payments (id) ON DELETE SET NULL,
  invoice_no         TEXT,
  amount_paid_paise  BIGINT         NOT NULL DEFAULT 0,
  started_at         TIMESTAMPTZ,
  expires_at         TIMESTAMPTZ,
  cancelled_at       TIMESTAMPTZ,
  cancel_reason      TEXT,
  report_frequency   TEXT           NOT NULL DEFAULT 'off'
                     CHECK (report_frequency IN ('off', 'monthly', 'weekly')),
  is_active          BOOLEAN        NOT NULL DEFAULT false,
  days_remaining     INTEGER,
  created_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ    NOT NULL DEFAULT now()
);

COMMENT ON TABLE billing.subscriptions IS
  'Current subscription mirror per user, refreshed from Mongo on every plan change';
COMMENT ON COLUMN billing.subscriptions.is_active IS
  'True when status = active and expires_at is in the future (kept current by the store)';

CREATE INDEX IF NOT EXISTS subscriptions_plan_idx
  ON billing.subscriptions (plan, status, expires_at DESC);
CREATE INDEX IF NOT EXISTS subscriptions_expiry_idx
  ON billing.subscriptions (expires_at)
  WHERE is_active = true;

-- ----------------------------------------------------------------------------
-- 9. subscription_changes — plan history (upgrades, renewals, cancellations)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.subscription_changes (
  id            BIGSERIAL   PRIMARY KEY,
  user_id       TEXT        NOT NULL
                REFERENCES billing.customers (user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  from_plan     TEXT,
  to_plan       TEXT        NOT NULL,
  from_status   TEXT,
  to_status     TEXT,
  from_expires_at TIMESTAMPTZ,
  to_expires_at   TIMESTAMPTZ,
  reason        TEXT,                                  -- purchase, renewal, upgrade, cancel, expiry
  source        TEXT        NOT NULL DEFAULT 'system'
                CHECK (source IN ('checkout', 'verify', 'webhook', 'admin_sync', 'manual', 'system')),
  payment_id    BIGINT      REFERENCES billing.payments (id) ON DELETE SET NULL,
  amount_paise  BIGINT,
  effective_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata      JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE billing.subscription_changes IS
  'Immutable history of every plan transition — churn, upgrade and renewal reporting';

CREATE INDEX IF NOT EXISTS subscription_changes_user_idx
  ON billing.subscription_changes (user_id, effective_at DESC);
CREATE INDEX IF NOT EXISTS subscription_changes_transition_idx
  ON billing.subscription_changes (from_plan, to_plan, effective_at DESC);

-- ----------------------------------------------------------------------------
-- 10. revenue_ledger — append-only double-entry style money ledger
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.revenue_ledger (
  id            BIGSERIAL     PRIMARY KEY,
  entry_date    DATE          NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  account       TEXT          NOT NULL
                CHECK (account IN ('revenue', 'gst_output', 'refund', 'gateway_fee', 'round_off')),
  direction     TEXT          NOT NULL CHECK (direction IN ('debit', 'credit')),
  amount_paise  BIGINT        NOT NULL CHECK (amount_paise >= 0),
  currency      VARCHAR(3)    NOT NULL DEFAULT 'INR',
  user_id       TEXT,
  payment_id    BIGINT        REFERENCES billing.payments (id) ON DELETE SET NULL,
  refund_id     BIGINT        REFERENCES billing.refunds (id) ON DELETE SET NULL,
  invoice_no    TEXT,
  narration     TEXT,
  metadata      JSONB,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE billing.revenue_ledger IS
  'Append-only ledger lines: every captured payment, its GST component, refunds and gateway fees. Sum per account reconciles to the books';

CREATE INDEX IF NOT EXISTS revenue_ledger_date_idx
  ON billing.revenue_ledger (entry_date DESC, account);
CREATE INDEX IF NOT EXISTS revenue_ledger_payment_idx
  ON billing.revenue_ledger (payment_id);
CREATE INDEX IF NOT EXISTS revenue_ledger_user_idx
  ON billing.revenue_ledger (user_id, entry_date DESC);

-- ----------------------------------------------------------------------------
-- 11. audit_log — who did what, from where (checkouts, cancels, admin actions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS billing.audit_log (
  id          BIGSERIAL   PRIMARY KEY,
  actor_type  TEXT        NOT NULL
              CHECK (actor_type IN ('user', 'admin', 'system', 'provider')),
  actor_id    TEXT,
  action      TEXT        NOT NULL,                 -- checkout.created, subscription.cancelled, ...
  entity      TEXT,                                 -- payment, invoice, subscription, refund
  entity_id   TEXT,
  ip_address  INET,
  user_agent  TEXT,
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE billing.audit_log IS
  'Audit trail for billing actions, independent of the payment timeline';

CREATE INDEX IF NOT EXISTS audit_log_actor_idx
  ON billing.audit_log (actor_type, actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_action_idx
  ON billing.audit_log (action, created_at DESC);

-- ----------------------------------------------------------------------------
-- updated_at triggers on every mutable table
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  target TEXT;
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'customers', 'checkout_sessions', 'payments', 'invoices',
    'refunds', 'subscriptions'
  ] LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS %I ON billing.%I',
      target || '_touch_updated_at', target
    );
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON billing.%I
       FOR EACH ROW EXECUTE FUNCTION billing.touch_updated_at()',
      target || '_touch_updated_at', target
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- Reporting views (CREATE OR REPLACE so they always match the tables)
-- ============================================================================

CREATE OR REPLACE VIEW billing.v_revenue_daily AS
SELECT
  (p.paid_at AT TIME ZONE 'Asia/Kolkata')::date            AS day,
  p.currency,
  COUNT(*)                                                 AS payment_count,
  COUNT(DISTINCT p.user_id)                                AS unique_customers,
  SUM(p.amount_paise)                                      AS gross_paise,
  COALESCE(SUM(r.refunded_paise), 0)                       AS refunded_paise,
  SUM(p.amount_paise) - COALESCE(SUM(r.refunded_paise), 0) AS net_paise,
  ROUND(SUM(p.amount_paise) / 100.0, 2)                    AS gross_inr,
  ROUND(AVG(p.amount_paise) / 100.0, 2)                    AS average_order_inr
FROM billing.payments p
LEFT JOIN (
  SELECT payment_id, SUM(amount_paise) AS refunded_paise
  FROM billing.refunds
  WHERE status = 'processed'
  GROUP BY payment_id
) r ON r.payment_id = p.id
WHERE p.status IN ('captured', 'partially_refunded', 'refunded')
  AND p.paid_at IS NOT NULL
GROUP BY 1, 2;

COMMENT ON VIEW billing.v_revenue_daily IS 'Day-wise collections (IST calendar day) with refunds netted out';

CREATE OR REPLACE VIEW billing.v_revenue_monthly AS
SELECT
  date_trunc('month', p.paid_at AT TIME ZONE 'Asia/Kolkata')::date AS month,
  p.currency,
  COUNT(*)                                                        AS payment_count,
  COUNT(DISTINCT p.user_id)                                       AS unique_customers,
  SUM(p.amount_paise)                                             AS gross_paise,
  COALESCE(SUM(r.refunded_paise), 0)                              AS refunded_paise,
  SUM(p.amount_paise) - COALESCE(SUM(r.refunded_paise), 0)        AS net_paise,
  ROUND(SUM(p.amount_paise) / 100.0, 2)                           AS gross_inr
FROM billing.payments p
LEFT JOIN (
  SELECT payment_id, SUM(amount_paise) AS refunded_paise
  FROM billing.refunds
  WHERE status = 'processed'
  GROUP BY payment_id
) r ON r.payment_id = p.id
WHERE p.status IN ('captured', 'partially_refunded', 'refunded')
  AND p.paid_at IS NOT NULL
GROUP BY 1, 2;

COMMENT ON VIEW billing.v_revenue_monthly IS 'Month-wise collections (IST) for dashboards and GST returns';

CREATE OR REPLACE VIEW billing.v_plan_performance AS
SELECT
  p.plan,
  p.billing_period,
  p.currency,
  COUNT(*)                                AS payment_count,
  COUNT(DISTINCT p.user_id)               AS unique_customers,
  SUM(p.amount_paise)                     AS gross_paise,
  ROUND(SUM(p.amount_paise) / 100.0, 2)   AS gross_inr,
  ROUND(AVG(p.amount_paise) / 100.0, 2)   AS average_order_inr,
  MIN(p.paid_at)                          AS first_payment_at,
  MAX(p.paid_at)                          AS last_payment_at
FROM billing.payments p
WHERE p.status IN ('captured', 'partially_refunded', 'refunded')
GROUP BY p.plan, p.billing_period, p.currency;

COMMENT ON VIEW billing.v_plan_performance IS 'Revenue and adoption split per plan and billing period';

CREATE OR REPLACE VIEW billing.v_active_subscriptions AS
SELECT
  s.user_id,
  c.email,
  c.full_name,
  c.phone,
  s.plan,
  s.status,
  s.billing_period,
  s.started_at,
  s.expires_at,
  s.amount_paid_paise,
  s.report_frequency,
  GREATEST(0, CEIL(EXTRACT(EPOCH FROM (s.expires_at - now())) / 86400))::int AS days_left
FROM billing.subscriptions s
JOIN billing.customers c ON c.user_id = s.user_id
WHERE s.is_active = true
  AND s.expires_at > now();

COMMENT ON VIEW billing.v_active_subscriptions IS 'Everyone who currently holds a paid plan, with days of coverage left';

CREATE OR REPLACE VIEW billing.v_checkout_funnel AS
SELECT
  date_trunc('day', cs.created_at AT TIME ZONE 'Asia/Kolkata')::date AS day,
  cs.plan,
  cs.billing_period,
  COUNT(*)                                                          AS sessions,
  COUNT(*) FILTER (WHERE cs.status = 'paid')                        AS paid_sessions,
  COUNT(*) FILTER (WHERE cs.status = 'failed')                      AS failed_sessions,
  COUNT(*) FILTER (WHERE cs.status = 'expired')                     AS expired_sessions,
  COUNT(*) FILTER (WHERE cs.status = 'cancelled')                   AS cancelled_sessions,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE cs.status = 'paid') / GREATEST(COUNT(*), 1), 2
  )                                                                 AS conversion_pct,
  SUM(cs.amount_paise) FILTER (WHERE cs.status = 'paid')            AS collected_paise
FROM billing.checkout_sessions cs
GROUP BY 1, 2, 3;

COMMENT ON VIEW billing.v_checkout_funnel IS 'Checkout conversion per day, plan and period — where users drop off';

CREATE OR REPLACE VIEW billing.v_gst_summary AS
SELECT
  i.financial_year,
  date_trunc('month', i.issued_at AT TIME ZONE 'Asia/Kolkata')::date AS month,
  i.currency,
  COUNT(*)                AS invoice_count,
  SUM(i.subtotal)         AS taxable_value,
  SUM(i.tax_amount)       AS tax_collected,
  SUM(i.total)            AS total_invoiced,
  SUM(i.total) FILTER (WHERE i.status = 'issued') AS total_live
FROM billing.invoices i
GROUP BY 1, 2, 3;

COMMENT ON VIEW billing.v_gst_summary IS 'Monthly GST summary built from issued invoices (taxable value, tax, total)';

CREATE OR REPLACE VIEW billing.v_payment_methods AS
SELECT
  COALESCE(p.method, 'unknown')                       AS method,
  COALESCE(p.card_network, p.bank, p.wallet, '—')     AS instrument,
  p.currency,
  COUNT(*)                                            AS payment_count,
  SUM(p.amount_paise)                                 AS gross_paise,
  ROUND(SUM(p.amount_paise) / 100.0, 2)               AS gross_inr
FROM billing.payments p
WHERE p.status IN ('captured', 'partially_refunded', 'refunded')
GROUP BY 1, 2, 3;

COMMENT ON VIEW billing.v_payment_methods IS 'Split of collections by payment instrument (UPI, card, netbanking, wallet)';

CREATE OR REPLACE VIEW billing.v_top_customers AS
SELECT
  c.user_id,
  c.email,
  c.full_name,
  c.phone,
  COUNT(p.id)                             AS paid_payments,
  SUM(p.amount_paise)                     AS lifetime_gross_paise,
  ROUND(SUM(p.amount_paise) / 100.0, 2)   AS lifetime_gross_inr,
  MIN(p.paid_at)                          AS first_paid_at,
  MAX(p.paid_at)                          AS last_paid_at
FROM billing.customers c
JOIN billing.payments p
  ON p.user_id = c.user_id
 AND p.status IN ('captured', 'partially_refunded', 'refunded')
GROUP BY c.user_id, c.email, c.full_name, c.phone
ORDER BY SUM(p.amount_paise) DESC;

COMMENT ON VIEW billing.v_top_customers IS 'Customer lifetime value ranking (customers without payments are excluded)';

-- ----------------------------------------------------------------------------
-- Record this schema version
-- ----------------------------------------------------------------------------
INSERT INTO billing.schema_migrations (version, note)
VALUES ('2026_12_09_billing_v1', 'Initial billing schema: customers, checkout sessions, payments, invoices, events, webhooks, refunds, subscriptions, ledger, audit')
ON CONFLICT (version) DO NOTHING;









