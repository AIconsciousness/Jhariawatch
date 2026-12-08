/**
 * Billing identity — everything printed on an invoice / receipt.
 *
 * Set these on Render (or in backend/.env). Nothing here is secret, so the same
 * values can be shown on the public receipt page.
 */
const crypto = require('crypto');

const FRONTEND_URL = (
  process.env.FRONTEND_URL ||
  process.env.APP_DEEPLINK_BASE ||
  'https://jhariawatch.chakravega.com'
).replace(/\/+$/, '');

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
  currency: 'INR',
  taxNote: process.env.BILLING_TAX_NOTE || 'Amount is inclusive of all applicable taxes.',
  seller,
  receiptToken,
  receiptLink,
  isValidReceiptToken
};

