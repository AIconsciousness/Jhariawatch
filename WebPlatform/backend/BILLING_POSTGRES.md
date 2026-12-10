# Billing database (Neon PostgreSQL)

JhariaWatch keeps **two** databases on purpose:

| Database | Role |
| --- | --- |
| **MongoDB (Atlas)** | Source of truth for the application — users, auth, risk zones, reports, alerts, and the `subscription.payments[]` list the Android app and website already read. Unchanged. |
| **PostgreSQL (Neon)** | The detailed, tabular **finance** record — 12 tables + 8 reporting views covering every checkout attempt, payment, invoice, refund, webhook delivery, subscription change, revenue ledger line and audit entry. |

Nothing moved out of MongoDB. Postgres is written *in addition*, and only when
`DATABASE_URL` is configured. If Postgres is down, payments still work: the
mirror logs a warning and `POST /api/billing/sync` (or `npm run db:backfill`)
repairs the gap afterwards.

---

## 1. Configure

Add to `WebPlatform/backend/.env` (and to the Render service's environment):

```
DATABASE_URL=postgresql://user:pass@ep-xxxx-pooler.<region>.aws.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://user:pass@ep-xxxx.<region>.aws.neon.tech/neondb?sslmode=require
BILLING_DB_ENABLED=true
PG_POOL_MAX=5
PG_STATEMENT_TIMEOUT_MS=15000
```

* `DATABASE_URL` — **pooled** endpoint (`-pooler` in the host). All runtime queries.
* `DATABASE_URL_UNPOOLED` — **direct** endpoint. Migrations and backfills only;
  PgBouncer's transaction mode breaks DDL and session state.
* TLS is verified (`rejectUnauthorized: true`). Set `PG_SSL_STRICT=false` only if
  a proxy breaks the chain.
* Local machines whose DNS resolver blocks `*.aws.neon.tech` (you get
  `ENOTFOUND` on a healthy database) can set `PG_DNS_SERVERS=8.8.8.8`.

Optional:

| Variable | Default | Meaning |
| --- | --- | --- |
| `BILLING_GST_RATE` | `18` | GST split out of the tax-inclusive plan price on invoices |
| `ADMIN_EMAILS` | – | Comma-separated allow-list of admin emails in addition to `role: "admin"` |
| `RAZORPAY_REFUNDS_ENABLED` | `false` | `true` = `POST /api/billing/refunds` really calls Razorpay |
| `PG_DNS_SERVERS` | – | Custom resolver for restricted networks |

## 2. Create the schema

```bash
cd WebPlatform/backend
npm run db:migrate      # applies src/db/schema.sql (idempotent)
npm run db:check        # lists tables / views / applied version
```

Re-running `db:migrate` is safe — every object is `IF NOT EXISTS`, so it can also
run on each deploy.

Copy existing history from MongoDB (idempotent, safe to repeat):

```bash
npm run db:backfill                 # every user that has billing data
npm run db:backfill -- --dry-run    # count only
npm run db:backfill -- --user <mongoId>
```

## 3. Schema

Schema name: **`billing`**. Money is stored as integer **paise**
(`amount_paise`) plus readable generated columns (`amount`, `net_paise`).

| Table | What it holds |
| --- | --- |
| `customers` | Billing identity per app user (email, phone, address snapshot, lifetime value, paid invoice count). Written on register, profile update, checkout and payment. |
| `checkout_sessions` | One row per Razorpay payment link: reference id, link id, short URL, plan, period, amount, status (`created/paid/expired/cancelled/failed`), IP, user agent, raw gateway payload. |
| `payments` | The money ledger. Provider payment/order/link/reference ids, status, captured flag, amount/fee/tax/net, refunded amount, method + instrument detail (card network/last4/type, bank, wallet, UPI vpa, RRN), customer + seller snapshots, error code/step/reason, period coverage, source (`checkout/verify/webhook/admin_sync/manual`), raw payload. |
| `invoices` | Immutable invoice document per captured payment: `JW/2026-27/0007`, financial year, sequence, seller + buyer snapshots, place of supply, subtotal/tax/total, receipt token/URL, email delivery state. |
| `payment_events` | Append-only timeline (`checkout.created`, `payment.captured`, `payment.refunded`, …). |
| `webhook_events` | Every Razorpay delivery stored verbatim before processing, deduplicated on `(provider, provider_event_id)`, with signature validity, processing state and error. |
| `refunds` | Refunds with provider refund id, amount, speed, reason, who initiated it. Payment and customer totals are recomputed from here. |
| `subscriptions` | Current plan mirror per user (plan, status, period, expiry, days remaining, `is_active`). |
| `subscription_changes` | Immutable plan-transition history — upgrades, renewals, cancellations, churn. |
| `revenue_ledger` | Append-only double-entry style lines: `revenue`, `gst_output`, `refund`, `gateway_fee`, `round_off`. |
| `audit_log` | Who did what, from where (checkouts, cancellations, admin syncs, refunds). |
| `schema_migrations` | Applied schema versions. |

### Views

| View | Purpose |
| --- | --- |
| `v_revenue_daily` | Collections per IST day, refunds netted |
| `v_revenue_monthly` | Monthly collections for dashboards / GST |
| `v_plan_performance` | Revenue and adoption per plan + period |
| `v_active_subscriptions` | Everyone holding a paid plan, with days left |
| `v_checkout_funnel` | Sessions vs paid per day/plan + conversion % |
| `v_gst_summary` | Monthly taxable value, tax, total invoiced |
| `v_payment_methods` | UPI / card / netbanking / wallet split |
| `v_top_customers` | Lifetime value ranking |

### Idempotency keys

| Table | Unique key |
| --- | --- |
| `payments` | `(provider, provider_payment_id)`, plus `invoice_no` |
| `invoices` | `invoice_no` |
| `webhook_events` | `(provider, provider_event_id)` (payload hash when the header is missing) |
| `refunds` | `(provider, provider_refund_id)` |
| `checkout_sessions` | `reference_id`, `(provider, provider_link_id)` |
| `customers` | `user_id` (Mongo `_id`), `lower(email)` |

Because `/verify`, the webhook and a replay all converge on the same keys, the
same payment can never be recorded — or invoiced — twice.

## 4. What the payment flow writes

| Step | Postgres |
| --- | --- |
| `POST /api/subscription/checkout` | `customers` upsert, `checkout_sessions` insert, `payment_events`, `audit_log` |
| `POST /api/subscription/verify` | `payments` upsert, `invoices` insert, `revenue_ledger` lines, `payment_events`, checkout marked `paid` |
| `POST /api/subscription/webhook` | `webhook_events` (raw, deduplicated) → same payment writes → webhook marked processed |
| Receipt email | `invoices.email_sent_at / provider / message_id / error` |
| `POST /api/subscription/cancel` | `subscriptions` + `subscription_changes`, `audit_log` |
| `POST /api/billing/refunds` | `refunds`, payment `refunded_paise`/`status`, ledger `refund` debit, `payment_events` |
| Register / profile update | `customers` + `subscriptions` snapshot refresh |

Every one of these is wrapped so a Postgres failure never fails the request.

## 5. API

Base path `/api/billing`. All responses: `{ success, data, error? }`; errors carry
bilingual messages (`{ en, hi }`) like the rest of the API.

Public / user:

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | enabled + connected + latency |
| GET | `/me/transactions` | signed-in user's own payments (paginated) |

Admin (`role: "admin"` or `ADMIN_EMAILS`):

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/summary` | today / 7d / 30d / month / FY revenue, subscribers, conversion |
| GET | `/transactions` | `?limit&offset&status&plan&period&mode&userId&email&from&to&q` |
| GET | `/transactions/:reference` | payment UUID, id, invoice no, `pay_…` or checkout reference |
| GET | `/invoices/:invoiceNo` | invoice + refunds |
| GET | `/revenue/daily` · `/revenue/monthly` | `?days` / `?months` |
| GET | `/plans` · `/methods` · `/customers/top` | breakdowns |
| GET | `/subscriptions` · `/subscriptions/history` | active plans, transitions |
| GET | `/checkout/funnel` | `?days` |
| GET | `/gst` · `/ledger` · `/webhooks` | compliance + operations |
| POST | `/sync` | `{}` all users, `{ userId }` one user |
| POST | `/refunds` | `{ paymentRef \| razorpayPaymentId, amountInr?, reason?, speed? }` |

`POST /refunds` only moves money when `RAZORPAY_REFUNDS_ENABLED=true`; otherwise it
records a refund that was already issued in the Razorpay dashboard.

## 6. Handy SQL

```sql
-- Today's collections (IST)
SELECT * FROM billing.v_revenue_daily ORDER BY day DESC LIMIT 7;

-- Everything about one payment
SELECT * FROM billing.payments WHERE provider_payment_id = 'pay_XXXXXXXXXXXX';

-- A customer's full timeline
SELECT event_type, status, amount_paise, occurred_at
FROM billing.payment_events WHERE user_id = '<mongoId>' ORDER BY occurred_at DESC;

-- Why is a payment stuck?
SELECT event_type, processed, error, received_at
FROM billing.webhook_events WHERE processed = false ORDER BY received_at DESC;

-- Reconcile the ledger against payments (should match)
SELECT account, direction, SUM(amount_paise)/100.0 AS inr
FROM billing.revenue_ledger GROUP BY 1,2 ORDER BY 1,2;

-- Invoice gap check for a financial year
SELECT invoice_sequence FROM billing.invoices
WHERE financial_year = '2026-27' ORDER BY invoice_sequence;
```

## 7. Operations

* **Pool sizing** — `PG_POOL_MAX=5` is plenty for one Render instance; Neon's
  pooler multiplexes anyway. Keep the API on the pooled URL.
* **Scale to zero** — Neon suspends an idle compute; the first query after that
  costs a few hundred ms. `/api/billing/summary` is the only heavier query and it
  is admin-only.
* **Branching** — for risky migrations, create a Neon branch, run
  `npm run db:migrate` against its connection string, verify, then promote.
* **Backups** — Neon keeps point-in-time restore; no extra backup job needed.
* **Exports** — anything in the views can be exported straight to CSV from the
  Neon console (`v_gst_summary` is the one accountants usually want).
* **No secrets in Postgres** — card data and gateway secrets never leave
  Razorpay; only the last4/network/vpa metadata Razorpay itself returns is stored.
* **Reconciliation** — after any outage run `npm run db:backfill` (or
  `POST /api/billing/sync`) and compare with `GET /api/billing/ledger`.
