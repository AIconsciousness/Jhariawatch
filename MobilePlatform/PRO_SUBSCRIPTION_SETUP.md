# JhariaWatch Pro & Builder plans — setup

Everything for paid plans is already merged into the backend and the Android app.
Only two secrets are missing: the Razorpay keys.

## 1. Add Razorpay keys on Render

Render → your backend service → **Environment**:

| Key | Value |
| --- | --- |
| `RAZORPAY_KEY_ID` | `rzp_test_…` (test) or `rzp_live_…` |
| `RAZORPAY_KEY_SECRET` | secret shown once in the Razorpay dashboard |
| `APP_DEEPLINK_BASE` | `https://jhariawatch.chakravega.com` (used in the payment callback) |

Razorpay → **Settings → Payment Links** must be enabled for the account.
Save → Render redeploys. `GET /api/subscription/plans` then returns `"configured": true`.

> Until the keys exist, the app shows a friendly "Payments are being activated"
> notice instead of a broken checkout — nothing crashes.

## 2. How the payment flow works (no native SDK needed)

1. App: `POST /api/subscription/checkout` with `{ plan: "pro", period: "monthly" }`.
2. Backend creates a Razorpay **Payment Link** (`POST /v1/payment_links`) with
   `notes.userId / notes.plan / notes.period`, returns `short_url`.
3. App opens `short_url` in the system browser (`expo-web-browser`).
4. When the user returns, the app calls `POST /api/subscription/verify`
   with `paymentLinkId`. The backend re-reads the link from Razorpay, checks
   `status === "paid"`, activates the plan for 30 / 365 days and emails a receipt.
5. Everything else is driven by `GET /api/subscription/status`.

Because the plan is written server-side only, users cannot fake a subscription.

## 3. Prices (change in `src/routes/subscriptionRoutes.js` → `PLANS`)

| Plan | Monthly | Yearly | Built for |
| --- | --- | --- | --- |
| Community | Free | Free | Residents, families, students |
| Pro | ₹99 | ₹799 (save 33%) | Students, researchers, journalists, individual owners |
| Builder & Institution | ₹499 | ₹3,999 (save 33%) | Builders, architects, real estate, mining contractors, government |

Each plan's `features`, `audience` and `tagline` are bilingual (en/hi) and are
rendered directly by the app, so marketing copy changes require no app release.

## 4. Emails

* `subscriptionReceipt` — sent automatically after a successful payment.
* `proDigest` — the professional monthly report; users can also trigger it
  instantly from the app (`POST /api/subscription/digest`, Pro/Builder only).

## 5. Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/subscription/plans` | – | Price list + `configured` flag |
| GET | `/api/subscription/status` | ✅ | Current plan, expiry, `isPro` |
| POST | `/api/subscription/checkout` | ✅ | Create Razorpay payment link |
| POST | `/api/subscription/verify` | ✅ | Confirm payment and activate |
| POST | `/api/subscription/digest` | ✅ Pro | Email the professional report |
| POST | `/api/subscription/cancel` | ✅ | Downgrade to Community |

## 6. Testing without real money

Use Razorpay **test mode** keys and the test card `4111 1111 1111 1111`
(any future expiry, CVV `123`, OTP `1234` as prompted). The user's plan flips to
Pro immediately after `verify`.
