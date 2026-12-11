/**
 * Billing identity — everything printed on an invoice / receipt.
 *
 * Set these on Render (or in backend/.env). Nothing here is secret, so the same
 * values can be shown on the public receipt page.
 */
const crypto = require('crypto');

/**
 * Hosts (host:port) that belong to this API itself. A payment callback or an
 * email link must never point at the API — nobody's app is served there.
 */
const SELF_HOST_SOURCES = [
  process.env.RENDER_EXTERNAL_URL,
  process.env.RENDER_EXTERNAL_HOSTNAME,
  process.env.BACKEND_URL,
  process.env.API_BASE_URL,
  process.env.PUBLIC_API_URL
];

const selfHosts = () =>
  SELF_HOST_SOURCES.map((raw) => {
    const text = String(raw || '').trim();
    if (!text) return null;
    try {
      return new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`).host;
    } catch {
      return null;
    }
  }).filter(Boolean);

const isSelfOrigin = (value) => {
  try {
    return selfHosts().includes(new URL(String(value)).host);
  } catch {
    return false;
  }
};

/**
 * Picks exactly ONE absolute origin for links that leave the API (payment-link
 * callbacks, receipt links, email CTAs).
 *
 * FRONTEND_URL is easy to mis-set on a host dashboard: it may arrive as a
 * comma-separated list ("https://api.example.com,https://www.example.com") or
 * without a scheme. Used as-is, a callback becomes
 * "https://api.example.com,https://www.example.com/pro?status=success", which the
 * buyer's browser reads as host "api.example.com,https:" — it can never open,
 * so money is captured but the app never hears about the payment. A list that
 * mixes in the API host would at least "work" as a URL but land on a 404, so any
 * candidate that is this API's own host is skipped when there is an alternative.
 */
const publicBaseUrl = (...sources) => {
  const candidates = [];
  for (const raw of sources) {
    for (const part of String(raw || '').split(/[,\s;]+/)) {
      const text = part.trim();
      if (!text) continue;
      const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
      try {
        const url = new URL(withScheme);
        if (!url.hostname) continue;
        const origin = `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, '')}`;
        if (!candidates.includes(origin)) candidates.push(origin);
      } catch {
        /* not a URL — skip it */
      }
    }
  }
  if (!candidates.length) return null;

  // Preference order: a real public domain first, then another Render service,
  // and only as a last resort this API itself (which serves no app).
  const rank = (origin) => {
    if (isSelfOrigin(origin)) return 3;
    try {
      if (/\.onrender\.com$/i.test(new URL(origin).hostname)) return 1;
    } catch {
      /* unreachable — it was validated above */
    }
    return 0;
  };

  return [...candidates].sort((a, b) => rank(a) - rank(b))[0];
};

const DEFAULT_FRONTEND_URL = 'https://jhariawatch.chakravega.com';

const FRONTEND_URL =
  publicBaseUrl(process.env.FRONTEND_URL, process.env.APP_DEEPLINK_BASE) || DEFAULT_FRONTEND_URL;

const rawFrontendUrl = String(process.env.FRONTEND_URL || '');
if (rawFrontendUrl && rawFrontendUrl.replace(/\/+$/, '') !== FRONTEND_URL) {
  console.warn(
    `[billing] FRONTEND_URL "${rawFrontendUrl}" is not a single absolute URL — using ${FRONTEND_URL} for payment callbacks and receipt links.`
  );
}

/** True only for "https://host/path" with no spaces or commas — safe to hand to Razorpay. */
const isAbsoluteHttpUrl = (value) => {
  const text = String(value || '');
  if (!/^https?:\/\//i.test(text) || /[,\s]/.test(text)) return false;
  try {
    const url = new URL(text);
    return Boolean(url.hostname);
  } catch {
    return false;
  }
};

const seller = () => ({
  brand: 'JhariaWatch',
  legalName: process.env.BUSINESS_LEGAL_NAME || 'CHAKRAVEGA TECHNOLOGIES PRIVATE LIMITED',
  address: process.env.BUSINESS_ADDRESS || 'Dhanbad, Jharkhand, India',
  gstin: process.env.BUSINESS_GSTIN || '',
  supportEmail: process.env.SUPPORT_EMAIL || process.env.CONTACT_EMAIL || 'jhariawatch@chakravega.com',
  supportPhone: process.env.SUPPORT_PHONE || '+91 72092 13003',
  website: FRONTEND_URL
});

const signingSecret = () =>
  process.env.RECEIPT_LINK_SECRET || process.env.JWT_SECRET || 'jhariawatch-receipt-link';

/** Unguessable capability token for one invoice (used in email / app links). */
const receiptToken = (invoiceNo) =>
  crypto.createHmac('sha256', signingSecret()).update(`receipt:${invoiceNo}`).digest('hex').slice(0, 32);

/** Shareable, login-free receipt URL: /receipt/JW%2F2026-27%2F0001?t=… */
const receiptLink = (invoiceNo) =>
  `${FRONTEND_URL}/receipt/${encodeURIComponent(invoiceNo)}?t=${receiptToken(invoiceNo)}`;

const isValidReceiptToken = (invoiceNo, token) => {
  if (!invoiceNo || !token) return false;
  const expected = receiptToken(invoiceNo);
  const given = String(token);
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
};

module.exports = {
  website: FRONTEND_URL,
  frontendUrl: FRONTEND_URL,
  isAbsoluteHttpUrl,
  isSelfOrigin,
  currency: 'INR',
  taxNote: process.env.BILLING_TAX_NOTE || 'Amount is inclusive of all applicable taxes.',
  seller,
  receiptToken,
  receiptLink,
  isValidReceiptToken
};

