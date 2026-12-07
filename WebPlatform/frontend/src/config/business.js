/**
 * Single source of truth for the company, billing and policy details that
 * appear on every public/commercial page of the website.
 *
 * Razorpay website verification (and Indian e-commerce rules) require the
 * merchant website to show the legal entity name, a reachable contact and a
 * clear refund/cancellation policy. Edit the values below once and every page
 * picks them up — /pro, /pricing, /refund-policy, /contact, footer, terms.
 *
 * Fields left as '' are simply skipped in the UI (no fake values are shown).
 */
export const BUSINESS = {
  brand: 'JhariaWatch',
  legalName: 'CHAKRAVEGA TECHNOLOGIES PRIVATE LIMITED',
  productType: 'Software as a Service (SaaS)',
  productSummary:
    'JhariaWatch is a subscription software platform for coal-field land subsidence monitoring (web dashboard + Android app). Subscriptions are digital services — no physical goods are sold or shipped.',
  website: 'https://jhariawatch.chakravega.com',
  androidApp: 'JhariaWatch for Android (v1.2.0)',

  // Contact
  supportEmail: 'support@chakravega.com',
  billingEmail: 'support@chakravega.com',
  privacyEmail: 'support@chakravega.com',
  phone: '', // TODO: add your support/registered phone number, e.g. '+91 98765 43210'
  supportHours: 'Monday – Saturday, 10:00 – 18:00 IST',
  responseTime: '2 business days',

  // Registered office (street lines optional — city/state/country are always shown)
  addressLines: [], // TODO: e.g. ['2nd Floor, …', 'Near …']
  city: 'Dhanbad',
  state: 'Jharkhand',
  postalCode: '', // TODO
  country: 'India',
  gstin: '', // TODO if you have one, e.g. '20ABCDE1234F1Z5'

  // Commerce
  currency: 'INR',
  paymentPartner: 'Razorpay',
  refundWindowDays: 7,
  policyLastUpdated: 'December 2026'
};

/** "Dhanbad, Jharkhand, India" (plus street lines when configured). */
export const businessAddress = () => {
  const parts = [
    ...(BUSINESS.addressLines || []).filter(Boolean),
    [BUSINESS.city, BUSINESS.postalCode].filter(Boolean).join(' - '),
    BUSINESS.state,
    BUSINESS.country
  ].filter(Boolean);
  return parts.join(', ');
};

/** ₹99 / ₹3,999 — Indian digit grouping. */
export const formatINR = (amount) =>
  `\u20B9${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const supportMailto = (subject) =>
  `mailto:${BUSINESS.supportEmail}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

/** "jhariawatch.chakravega.com" — shown without the protocol in business details. */
export const websiteHost = () => BUSINESS.website.replace(/^https?:\/\//, '').replace(/\/$/, '');

export default BUSINESS;
