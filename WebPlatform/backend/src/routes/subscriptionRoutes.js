const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const RiskZone = require('../models/RiskZone');
const Counter = require('../models/Counter');
const billing = require('../config/billing');
const authMiddleware = require('../middlewares/authMiddleware');
const { sendEmail, emailTemplates } = require('../services/emailService');
const billingStore = require('../services/billingStore');

const router = express.Router();

/**
 * JhariaWatch Pro / Builder subscriptions.
 *
 * Payments run through Razorpay *Payment Links*: the backend opens a hosted
 * checkout page, the app opens it in the system browser and then polls
 * /status (or calls /verify) once the user comes back. This keeps the app free
 * of a native payment SDK while still being a real, PCI-safe Razorpay flow.
 *
 * Every successful payment is written to `user.subscription.payments[]` with a
 * sequential invoice number, and a receipt is emailed. POST /webhook does the
 * same work from Razorpay's side, so a buyer who closes the tab still gets the
 * plan and the receipt.
 *
 * Required environment variables (set on Render):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   (live keys — server side only)
 *   RAZORPAY_WEBHOOK_SECRET                (same value as the Razorpay webhook)
 *   BUSINESS_LEGAL_NAME, BUSINESS_ADDRESS, BUSINESS_GSTIN, SUPPORT_EMAIL
 */


const RAZORPAY_API = 'https://api.razorpay.com/v1';

const PLANS = {
  free: {
    id: 'free',
    name: { en: 'Community', hi: 'कम्युनिटी' },
    tagline: { en: 'Free forever', hi: 'हमेशा मुफ़्त' },
    price: { monthly: 0, yearly: 0 },
    audience: { en: 'Residents, families, students', hi: 'निवासी, परिवार, छात्र' },
    features: [
      { en: 'Live risk map for every Jharia zone', hi: 'झरिया के हर ज़ोन का लाइव जोखिम मैप' },
      { en: 'Risk at your location + nearest zone', hi: 'आपकी लोकेशन और नज़दीकी ज़ोन का जोखिम' },
      { en: 'Alerts, damage reports, news feed', hi: 'अलर्ट, नुकसान रिपोर्ट, न्यूज़ फ़ीड' }
    ]
  },
  pro: {
    id: 'pro',
    name: { en: 'Pro', hi: 'प्रो' },
    tagline: { en: 'For students, researchers & homeowners', hi: 'छात्र, शोधकर्ता और मकान मालिक' },
    // TEST PRICE — set for real Razorpay checkout verification, then put the
    // public price back (₹99 / ₹799) and delete this block. Monthly is ₹2 for
    // the test; yearly is 12 × ₹2 so the "save %" maths stays honest.
    // Keep it in sync with FALLBACK_PLANS in WebPlatform/frontend/src/pages/Pricing.jsx.
    // price: { monthly: 99, yearly: 799 },
    price: { monthly: 2, yearly: 24 },
    audience: {
      en: 'Students, researchers, journalists, individual property owners',
      hi: 'छात्र, शोधकर्ता, पत्रकार, व्यक्तिगत संपत्ति मालिक'
    },
    features: [
      { en: 'Everything in Community', hi: 'कम्युनिटी की सभी सुविधाएँ' },
      { en: 'Sentinel-1 history charts (24 months)', hi: 'सेंटिनल-1 इतिहास चार्ट (24 महीने)' },
      { en: 'Monthly subsidence digest on email', hi: 'हर महीने ईमेल पर सबसिडेंस रिपोर्ट' },
      { en: 'Zone safety sheet download', hi: 'ज़ोन सेफ्टी शीट डाउनलोड' },
      { en: 'Priority email support', hi: 'प्राथमिकता ईमेल सहायता' }
    ]
  },
  builder: {
    id: 'builder',
    name: { en: 'Builder & Institution', hi: 'बिल्डर और संस्थान' },
    tagline: { en: 'For construction, mining & government teams', hi: 'निर्माण, माइनिंग और सरकारी टीमों के लिए' },
    price: { monthly: 499, yearly: 3999 },
    audience: {
      en: 'Builders, architects, real estate, mining contractors, researchers, government',
      hi: 'बिल्डर, आर्किटेक्ट, रियल एस्टेट, माइनिंग ठेकेदार, शोधकर्ता, सरकार'
    },
    features: [
      { en: 'Everything in Pro', hi: 'प्रो की सभी सुविधाएँ' },
      { en: 'Pre-construction land stability report (PDF)', hi: 'निर्माण-पूर्व भूमि स्थिरता रिपोर्ट (PDF)' },
      { en: 'Whole-coalfield trend export (CSV)', hi: 'पूरे कोलफील्ड ट्रेंड का निर्यात (CSV)' },
      { en: 'Weekly digest + monthly deep-dive email', hi: 'साप्ताहिक डाइजेस्ट + मासिक विस्तृत ईमेल' },
      { en: 'Up to 3 team logins', hi: '3 टीम लॉगिन तक' },
      { en: 'Same-day support (Mon-Sat)', hi: 'उसी दिन सहायता (सोम-शनि)' }
    ]
  }
};

const PAISE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Plans are priced tax-inclusive, so the invoice has to split the GST out of
 * the amount actually charged. 18% is the standard rate for SaaS in India;
 * override with BILLING_GST_RATE if that ever changes.
 */
const GST_RATE = Number(process.env.BILLING_GST_RATE || 18);

const taxSplit = (amountPaise) => {
  const gross = Math.round(Number(amountPaise || 0));
  if (!GST_RATE) return { taxPaise: 0, taxablePaise: gross };
  const taxablePaise = Math.round((gross * 100) / (100 + GST_RATE));
  return { taxPaise: gross - taxablePaise, taxablePaise };
};

const planNames = (planId) => (PLANS[planId] && PLANS[planId].name) || PLANS.pro.name;


const isConfigured = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const normalizePhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return undefined;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
};

const razorpayRequest = async (path, options = {}) => {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const response = await fetch(`${RAZORPAY_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.error?.description || `Razorpay request failed (${response.status})`);
    error.statusCode = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
};

const isActiveSubscriber = (user) => {
  const sub = user?.subscription;
  if (!sub || sub.plan === 'free' || sub.status !== 'active') return false;
  if (!sub.expiresAt) return false;
  return new Date(sub.expiresAt).getTime() > Date.now();
};

/** Indian financial year label for a date: 2026-12-09 → "2026-27". */
const financialYear = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getUTCMonth() + 1 >= 4 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
};

/** Sequential, financial-year scoped invoice number: JW/2026-27/0007 */
const nextInvoiceNumber = async (date = new Date()) => {
  const fy = financialYear(date);
  const seq = await Counter.next(`invoice:${fy}`);
  return `JW/${fy}/${String(seq).padStart(4, '0')}`;
};

const formatINR = (amount) => `\u20B9${Number(amount || 0).toLocaleString('en-IN')}`;

/**
 * Public (client-safe) view of one stored payment. Used by /invoices, by
 * /verify and by the receipt email, so a receipt always looks identical
 * whether it is opened on the web, in the app or in an email client.
 */
const receiptPayload = (user, payment) => {
  const plan = PLANS[payment.plan] || PLANS.pro;
  const seller = billing.seller();
  const amount = Number(payment.amount || 0);
  const invoiceNo = payment.invoiceNo || null;

  return {
    invoiceNo,
    paymentId: payment.paymentId || null,
    paymentLinkId: payment.paymentLinkId || null,
    provider: 'Razorpay',
    providerMode: String(process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_live') ? 'live' : 'test',
    plan: payment.plan || 'pro',
    planName: plan.name,
    period: payment.period || 'monthly',
    periodStart: payment.periodStart || payment.paidAt || null,
    periodEnd: payment.periodEnd || null,
    amount,
    amountFormatted: formatINR(amount),
    currency: payment.currency || billing.currency,
    status: payment.status || 'paid',
    method: payment.method || 'Razorpay',
    paidAt: payment.paidAt || null,
    taxes: {
      included: true,
      note: billing.taxNote,
      gstin: seller.gstin || null
    },
    customer: {
      name: user.name || null,
      email: user.email || null,
      phone: user.phone || null
    },
    seller,
    receiptUrl: invoiceNo ? billing.receiptLink(invoiceNo) : `${billing.website}/pro`,
    supportEmail: seller.supportEmail,
    supportPhone: seller.supportPhone
  };
};

const subscriptionPayload = (user) => {
  const sub = (user?.subscription && (user.subscription.toObject?.() || user.subscription)) || {};
  const payments = Array.isArray(sub.payments) ? sub.payments : [];
  const paidPayments = payments.filter((entry) => entry.status === 'paid');
  const lastPayment = paidPayments.length ? paidPayments[paidPayments.length - 1] : null;

  return {
    plan: sub.plan || 'free',
    status: sub.status || 'active',
    period: sub.period || 'monthly',
    startedAt: sub.startedAt || null,
    expiresAt: sub.expiresAt || null,
    reportFrequency: sub.reportFrequency || 'off',
    amountPaid: sub.amountPaid || 0,
    invoiceNo: sub.invoiceNo || lastPayment?.invoiceNo || null,
    lastPaymentAt: lastPayment?.paidAt || null,
    paymentsCount: paidPayments.length,
    isPro: isActiveSubscriber(user),
    planName: PLANS[sub.plan || 'free']?.name || PLANS.free.name,
    planFeatures: PLANS[sub.plan || 'free']?.features || PLANS.free.features
  };
};

/**
 * Mirrors a captured payment into the PostgreSQL finance ledger.
 *
 * MongoDB is already saved by the time this runs, so every failure here is
 * logged and swallowed: a ledger outage must never turn a good payment into an
 * error the buyer can see. POST /api/billing/sync repairs any gap.
 */
const mirrorPayment = async ({
  user,
  payment,
  source = 'webhook',
  providerPayload = null,
  methodDetail = null,
  referenceId = null,
  ip = null,
  userAgent = null,
  renewing = false
}) => {
  if (!billingStore.isEnabled()) return null;

  try {
    const seller = billing.seller();
    const amountPaise = Math.round(Number(payment.amount || 0) * PAISE);
    const tax = taxSplit(amountPaise);
    const invoiceNo = payment.invoiceNo || null;
    const paid = payment.status === 'paid';

    return await billingStore.recordPayment({
      user,
      plan: payment.plan,
      period: payment.period,
      amountPaise,
      taxPaise: tax.taxPaise,
      paymentId: payment.paymentId || null,
      linkId: payment.paymentLinkId || null,
      referenceId,
      status: paid ? 'captured' : payment.status === 'refunded' ? 'refunded' : 'failed',
      captured: paid,
      method: payment.method || null,
      methodDetail,
      paidAt: payment.paidAt || null,
      periodStart: payment.periodStart || null,
      periodEnd: payment.periodEnd || null,
      invoiceNo,
      invoiceSequence: invoiceNo ? Number(String(invoiceNo).split('/').pop()) || null : null,
      seller: {
        legalName: seller.legalName,
        gstin: seller.gstin,
        address: seller.address,
        email: seller.supportEmail,
        phone: seller.supportPhone,
        website: seller.website
      },
      planNames: planNames(payment.plan),
      description: `JhariaWatch ${planNames(payment.plan).en} plan — ${
        payment.period === 'yearly' ? '1 year' : '1 month'
      }`,
      source,
      notes: { invoiceNo, gateway: 'razorpay', renewing: Boolean(renewing) },
      providerPayload,
      receiptToken: invoiceNo ? billing.receiptToken(invoiceNo) : null,
      receiptUrl: invoiceNo ? billing.receiptLink(invoiceNo) : null,
      ip,
      userAgent,
      reason: renewing ? 'renewal' : 'purchase'
    });
  } catch (error) {
    console.error('Billing ledger mirror failed:', error.message);
    return null;
  }
};

/**
 * Records a successful payment and activates/extends the plan.
 * Idempotent: the same Razorpay payment id is never applied twice (both
 * /verify and the webhook call this for the same payment).
 */
const activateSubscription = async (user, purchase) => {
  const { plan, period, paymentId, paymentLinkId, amountPaise, method, paidAt, invoiceNo } = purchase;
  const current = user.subscription ? user.subscription.toObject?.() || user.subscription : {};
  const payments = Array.isArray(current.payments) ? [...current.payments] : [];

  const duplicate = paymentId
    ? payments.find((entry) => entry.paymentId && entry.paymentId === paymentId && entry.status === 'paid')
    : null;
  if (duplicate) {
    return { activated: false, duplicate: true, payment: duplicate };
  }

  const days = period === 'yearly' ? 365 : 30;
  const paidAtDate = paidAt ? new Date(paidAt) : new Date();
  const amount = Math.round(Number(amountPaise || 0) / PAISE);
  // Allocated only when this payment is actually new, so a duplicate
  // /verify + webhook pair never burns an invoice number.
  const resolvedInvoiceNo = invoiceNo || (await nextInvoiceNumber(paidAtDate));

  const previousExpiry = current.expiresAt ? new Date(current.expiresAt) : null;
  const renewing =
    current.plan === plan &&
    current.status === 'active' &&
    previousExpiry &&
    previousExpiry.getTime() > paidAtDate.getTime();
  const expiresAt = new Date((renewing ? previousExpiry.getTime() : paidAtDate.getTime()) + days * DAY_MS);

  const payment = {
    paymentId: paymentId || null,
    paymentLinkId: paymentLinkId || current.paymentLinkId || null,
    invoiceNo: resolvedInvoiceNo,
    plan,
    period,
    amount,
    currency: billing.currency,
    status: 'paid',
    method: method || 'Razorpay',
    paidAt: paidAtDate,
    periodStart: paidAtDate,
    periodEnd: expiresAt
  };
  payments.push(payment);

  user.subscription = {
    ...current,
    plan,
    status: 'active',
    period,
    provider: 'razorpay',
    paymentId: payment.paymentId,
    paymentLinkId: payment.paymentLinkId,
    invoiceNo: payment.invoiceNo,
    amountPaid: amount,
    startedAt: paidAtDate,
    expiresAt,
    reportFrequency: plan === 'builder' ? 'weekly' : 'monthly',
    payments
  };
  await user.save();

  return { activated: true, duplicate: false, payment };
};

/** Emails the invoice/receipt. Never throws — a mail outage must not fail a payment. */
const sendReceipt = async (user, receipt) => {
  try {
    const result = await sendEmail(user.email, emailTemplates.subscriptionReceipt(user, receipt));
    if (!result?.success) {
      console.warn('Subscription receipt email not delivered:', user.email);
      await billingStore.markInvoiceEmail({
        invoiceNo: receipt.invoiceNo,
        error: String(result?.error || 'not delivered').slice(0, 500)
      });
    } else {
      await billingStore.markInvoiceEmail({
        invoiceNo: receipt.invoiceNo,
        provider: result.provider || 'email',
        messageId: result.messageId || null
      });
    }
    return result;
  } catch (error) {
    console.error('Subscription receipt email failed:', error.message);
    await billingStore.markInvoiceEmail({ invoiceNo: receipt.invoiceNo, error: error.message.slice(0, 500) });
    return { success: false };
  }
};

/** Best-effort lookup of a Razorpay payment for its method + capture timestamp. */
const paymentMeta = async (paymentId) => {
  if (!paymentId) return {};
  try {
    const payment = await razorpayRequest(`/payments/${paymentId}`);
    return {
      method: payment?.method || null,
      paidAt: payment?.created_at ? new Date(payment.created_at * 1000) : null,
      amountPaise: payment?.amount || null,
      raw: payment || null
    };
  } catch (error) {
    console.warn('Could not read Razorpay payment', paymentId, error.message);
    return {};
  }
};

/**
 * Flattens the instrument detail Razorpay returns into the columns the ledger
 * stores (card network/last4, bank, wallet, UPI vpa, RRN, failure reason).
 */
const instrumentDetail = (payment) => ({
  card_network: payment?.card?.network || null,
  card_last4: payment?.card?.last4 || null,
  card_type: payment?.card?.type || null,
  bank: payment?.bank || null,
  wallet: payment?.wallet || null,
  vpa: payment?.vpa || null,
  upi_transaction_id: payment?.acquirer_data?.upi_transaction_id || null,
  rrn: payment?.acquirer_data?.rrn || null,
  error_code: payment?.error_code || null,
  error_description: payment?.error_description || null,
  error_source: payment?.error_source || null,
  error_step: payment?.error_step || null,
  error_reason: payment?.error_reason || null
});

// Last reconcile per payment link, so a polling page cannot hammer Razorpay.
const reconcileChecks = new Map();

/**
 * Settles a payment whose browser never came back.
 *
 * A paid link can stay "pending" for a long time when the return redirect is
 * broken, the buyer closes the tab, pays the QR from a phone, or the Razorpay
 * webhook is not configured — the money is captured but the account still shows
 * the free plan. While a checkout is pending, ask Razorpay whether that link was
 * paid and run the same activation the webhook/verify path runs.
 */
const reconcilePendingCheckout = async (user) => {
  const pending = user?.subscription ? user.subscription.toObject?.() || user.subscription : null;
  const linkId = pending?.paymentLinkId || null;
  if (!linkId || pending.status !== 'pending' || !isConfigured()) return null;

  const lastCheck = reconcileChecks.get(linkId) || 0;
  if (Date.now() - lastCheck < 10 * 1000) return null;
  reconcileChecks.set(linkId, Date.now());

  try {
    const link = await razorpayRequest(`/payment_links/${linkId}`);
    if (link.status === 'expired' || link.status === 'cancelled') {
      // Dead link: stop polling it. A fresh checkout always creates a new one.
      reconcileChecks.set(linkId, Date.now() + 60 * 60 * 1000);
      return null;
    }
    if (link.status !== 'paid') return null;

    // Same ownership rule as POST /verify: never settle a link that belongs to
    // another account.
    if (link.notes?.userId && String(link.notes.userId) !== String(user._id)) {
      console.warn(`Pending checkout ${linkId} belongs to another account — ignored for user ${user._id}`);
      reconcileChecks.set(linkId, Date.now() + 60 * 60 * 1000);
      return null;
    }

    const paymentId = link.payment_id || null;
    const meta = await paymentMeta(paymentId);
    const planId = PLANS[link.notes?.plan] && link.notes.plan !== 'free' ? link.notes.plan : 'pro';
    const period = link.notes?.period === 'yearly' ? 'yearly' : 'monthly';

    const result = await activateSubscription(user, {
      plan: planId,
      period,
      paymentId,
      paymentLinkId: link.id,
      amountPaise: meta.amountPaise || link.amount_paid || link.amount,
      method: meta.method,
      paidAt: meta.paidAt
    });

    if (result.activated) {
      const invoice = receiptPayload(user, result.payment);
      await sendReceipt(user, invoice);
      await mirrorPayment({
        user,
        payment: result.payment,
        source: 'verify',
        providerPayload: meta.raw || null,
        methodDetail: meta.raw ? instrumentDetail(meta.raw) : null,
        referenceId: meta.raw?.notes?.referenceId || null
      });
      await billingStore.markCheckoutSession({
        linkId,
        status: 'paid',
        paidAt: result.payment.paidAt,
        payload: meta.raw || null
      });
      console.log(
        `Settled a paid-but-unclaimed checkout — user=${user._id} plan=${planId} link=${linkId} payment=${paymentId}`
      );
    }

    return user;
  } catch (error) {
    console.warn('Pending checkout reconcile skipped:', error.message);
    return null;
  }
};

// GET /api/subscription/plans  — public price list
router.get('/plans', (req, res) => {
  res.json({
    success: true,
    data: { currency: 'INR', configured: isConfigured(), plans: Object.values(PLANS) }
  });
});

// GET /api/subscription/status — signed-in user's plan
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    // Self-heal: a paid link whose browser never came back is settled here, so
    // "money taken, plan still pending" cannot survive a page reload.
    const settledUser = await reconcilePendingCheckout(user);

    res.json({
      success: true,
      data: { subscription: subscriptionPayload(settledUser || user), configured: isConfigured() }
    });
  } catch (error) {
    console.error('Subscription status error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not load subscription', hi: 'सदस्यता लोड नहीं हो सकी' } }
    });
  }
});

// POST /api/subscription/checkout — create a Razorpay payment link
router.post('/checkout', authMiddleware, async (req, res) => {
  try {
    const planId = String(req.body.plan || '').toLowerCase();
    const period = req.body.period === 'yearly' ? 'yearly' : 'monthly';
    const plan = PLANS[planId];

    if (!plan || planId === 'free') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PLAN', message: { en: 'Choose a valid paid plan', hi: 'सही पेड प्लान चुनें' } }
      });
    }

    if (!isConfigured()) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'PAYMENTS_NOT_CONFIGURED',
          message: {
            en: 'Payments are being activated. Please try again shortly or write to support@chakravega.com.',
            hi: 'भुगतान सेवा सक्रिय हो रही है। थोड़ी देर बाद प्रयास करें या support@chakravega.com पर लिखें।'
          }
        }
      });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const amountPaise = plan.price[period] * PAISE;
    // Where Razorpay sends the buyer back after paying. It must be one absolute
    // URL: a comma-separated / scheme-less FRONTEND_URL once produced a callback
    // like "https://api.host,https://site/pro" which no browser can open, so the
    // money was captured but the app never learned about the payment. The buyer's
    // own Origin is the safest source — it *is* the app — with the configured
    // FRONTEND_URL as the fallback. Refuse to create a link we cannot receive a
    // return from.
    const requestOrigin = (() => {
      const trimmed = String(req.get('origin') || '').trim().replace(/\/+$/, '');
      if (!billing.isAbsoluteHttpUrl(trimmed) || billing.isSelfOrigin(trimmed)) return null;
      return trimmed;
    })();
    const callbackUrl = `${requestOrigin || billing.website}/pro?status=success`;
    if (!billing.isAbsoluteHttpUrl(callbackUrl)) {
      console.error('Checkout blocked: no usable callback URL. FRONTEND_URL =', process.env.FRONTEND_URL, '->', callbackUrl);
      return res.status(503).json({
        success: false,
        error: {
          code: 'PAYMENTS_MISCONFIGURED',
          message: {
            en: `Payments are temporarily unavailable. Please write to ${billing.seller().supportEmail} and we will send you a payment link.`,
            hi: `भुगतान अभी उपलब्ध नहीं है। कृपया ${billing.seller().supportEmail} पर लिखें — हम सीधा पेमेंट लिंक भेज देंगे।`
          }
        }
      });
    }

    // Razorpay echoes reference_id back on the payment, so a receipt can always
    // be traced to the exact checkout attempt.
    const referenceId = `JW-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const link = await razorpayRequest('/payment_links', {
      method: 'POST',
      body: JSON.stringify({
        amount: amountPaise,
        currency: billing.currency,
        accept_partial: false,
        reference_id: referenceId,
        description: `JhariaWatch ${plan.name.en} plan — ${period === 'yearly' ? '1 year' : '1 month'} (${billing.seller().legalName})`,
        customer: {
          name: user.name,
          email: user.email,
          contact: normalizePhone(user.phone)
        },
        notify: { email: true, sms: false },
        reminder_enable: true,
        notes: {
          userId: String(user._id),
          plan: planId,
          period,
          email: user.email,
          referenceId
        },
        callback_url: callbackUrl,
        callback_method: 'get',
        expire_by: Math.floor(Date.now() / 1000) + 60 * 60
      })
    });

    user.subscription = {
      ...(user.subscription ? user.subscription.toObject?.() || user.subscription : {}),
      plan: planId,
      status: 'pending',
      period,
      provider: 'razorpay',
      paymentLinkId: link.id,
      amountPaid: plan.price[period]
    };
    await user.save();

    // Ledger: every checkout attempt is its own row (conversion + traceability).
    await billingStore.recordCheckoutSession({
      user,
      plan: planId,
      period,
      amountPaise,
      currency: billing.currency,
      referenceId: link.reference_id || referenceId,
      link,
      description: `JhariaWatch ${plan.name.en} plan — ${period === 'yearly' ? '1 year' : '1 month'} (${
        billing.seller().legalName
      })`,
      callbackUrl,
      notes: { userId: String(user._id), plan: planId, period, email: user.email, referenceId },
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      ip: req.ip,
      userAgent: req.headers['user-agent'] || null
    });

    res.json({
      success: true,
      data: {
        paymentLinkId: link.id,
        shortUrl: link.short_url,
        referenceId: link.reference_id || referenceId,
        amount: plan.price[period],
        currency: billing.currency,
        plan: planId,
        period,
        keyId: process.env.RAZORPAY_KEY_ID,
        invoiceNote: billing.taxNote
      }
    });
  } catch (error) {
    console.error('Checkout error:', error.message, error.payload || '');
    res.status(502).json({
      success: false,
      error: {
        code: 'CHECKOUT_FAILED',
        message: { en: 'Could not start the payment. Please retry.', hi: 'भुगतान शुरू नहीं हो सका। फिर से प्रयास करें।' }
      }
    });
  }
});


// POST /api/subscription/verify — confirm a payment link / payment and activate
router.post('/verify', authMiddleware, async (req, res) => {
  try {
    if (!isConfigured()) {
      return res.status(503).json({
        success: false,
        error: { code: 'PAYMENTS_NOT_CONFIGURED', message: { en: 'Payments are not configured yet', hi: 'भुगतान कॉन्फ़िगर नहीं है' } }
      });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const { paymentLinkId, razorpayPaymentId } = req.body;
    const pending = user.subscription ? user.subscription.toObject?.() || user.subscription : {};
    let plan = pending.plan;
    let period = pending.period || 'monthly';
    let amountPaise = (pending.amountPaid || 0) * PAISE;
    let paymentId = razorpayPaymentId || null;
    let paid = false;

    if (paymentLinkId) {
      const link = await razorpayRequest(`/payment_links/${paymentLinkId}`);

      if (link.notes?.userId && String(link.notes.userId) !== String(req.userId)) {
        return res.status(403).json({
          success: false,
          error: { code: 'LINK_MISMATCH', message: { en: 'This payment belongs to another account', hi: 'यह भुगतान किसी दूसरे खाते का है' } }
        });
      }

      paid = link.status === 'paid';
      paymentId = link.payment_id || paymentId;
      amountPaise = link.amount_paid || link.amount || amountPaise;
      plan = link.notes?.plan || plan;
      period = link.notes?.period || period;
    } else if (razorpayPaymentId) {
      const payment = await razorpayRequest(`/payments/${razorpayPaymentId}`);

      if (payment.notes?.userId && String(payment.notes.userId) !== String(req.userId)) {
        return res.status(403).json({
          success: false,
          error: { code: 'PAYMENT_MISMATCH', message: { en: 'This payment belongs to another account', hi: 'यह भुगतान किसी दूसरे खाते का है' } }
        });
      }

      paid = payment.status === 'captured' || payment.status === 'authorized';
      plan = payment.notes?.plan || plan;
      period = payment.notes?.period || period;
      amountPaise = payment.amount || amountPaise;
      paymentId = payment.id;
    } else {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_PAYMENT_ID', message: { en: 'Payment reference missing', hi: 'भुगतान संदर्भ नहीं मिला' } }
      });
    }

    if (!paid) {
      return res.status(402).json({
        success: false,
        error: { code: 'PAYMENT_PENDING', message: { en: 'Payment is not completed yet', hi: 'भुगतान अभी पूरा नहीं हुआ' } }
      });
    }

    const validPlan = PLANS[plan] && plan !== 'free' ? plan : 'pro';
    const meta = await paymentMeta(paymentId);
    const result = await activateSubscription(user, {
      plan: validPlan,
      period,
      paymentId: paymentId || null,
      paymentLinkId: paymentLinkId || pending.paymentLinkId,
      amountPaise: meta.amountPaise || amountPaise,
      method: meta.method,
      paidAt: meta.paidAt
    });

    const invoice = receiptPayload(user, result.payment);
    if (result.activated) {
      await sendReceipt(user, invoice);

      // Ledger mirror (Postgres): payment detail, GST split, invoice, ledger rows.
      await mirrorPayment({
        user,
        payment: result.payment,
        source: 'verify',
        providerPayload: meta.raw || null,
        methodDetail: meta.raw ? instrumentDetail(meta.raw) : null,
        referenceId: meta.raw?.notes?.referenceId || null,
        ip: req.ip,
        userAgent: req.headers['user-agent'] || null,
        renewing: Boolean(pending.expiresAt && new Date(pending.expiresAt).getTime() > Date.now())
      });

      await billingStore.markCheckoutSession({
        linkId: result.payment.paymentLinkId || paymentLinkId || pending.paymentLinkId,
        status: 'paid',
        paidAt: result.payment.paidAt,
        payload: meta.raw || null
      });
    }

    res.json({
      success: true,
      data: {
        subscription: subscriptionPayload(user),
        invoice,
        alreadyActive: !result.activated,
        message: {
          en: 'Payment received — your invoice has been emailed.',
          hi: 'भुगतान प्राप्त हुआ — आपका इनवॉइस ईमेल कर दिया गया है।'
        }
      }
    });
  } catch (error) {
    console.error('Verify payment error:', error.message, error.payload || '');
    res.status(502).json({
      success: false,
      error: {
        code: 'VERIFY_FAILED',
        message: { en: 'Could not confirm the payment yet. Retry in a minute.', hi: 'भुगतान की पुष्टि नहीं हो सकी। एक मिनट बाद फिर देखें।' }
      }
    });
  }
});

// POST /api/subscription/cancel — downgrade to the free plan
router.post('/cancel', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    user.subscription = {
      ...(user.subscription ? user.subscription.toObject?.() || user.subscription : {}),
      plan: 'free',
      status: 'cancelled',
      reportFrequency: 'off',
      expiresAt: new Date()
    };
    await user.save();

    // Ledger: mirror the downgrade and record who cancelled.
    await billingStore.syncSubscription(user, { source: 'system', reason: 'cancel', forceLog: true });
    await billingStore.audit({
      actorType: 'user',
      actorId: String(user._id),
      action: 'subscription.cancelled',
      entity: 'subscription',
      entityId: String(user._id),
      ip: req.ip,
      userAgent: req.headers['user-agent'] || null,
      metadata: { plan: 'free' }
    });

    res.json({
      success: true,
      message: { en: 'Subscription cancelled', hi: 'सदस्यता रद्द कर दी गई' },
      data: { subscription: subscriptionPayload(user) }
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not cancel subscription', hi: 'सदस्यता रद्द नहीं हो सकी' } }
    });
  }
});

// POST /api/subscription/digest — email the professional report right now
router.post('/digest', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    if (!isActiveSubscriber(user)) {
      return res.status(402).json({
        success: false,
        error: {
          code: 'PRO_REQUIRED',
          message: { en: 'This report is available on Pro and Builder plans', hi: 'यह रिपोर्ट प्रो और बिल्डर प्लान में उपलब्ध है' }
        }
      });
    }

    const zones = await RiskZone.find({ isActive: true })
      .select('zoneId zoneName riskLevel subsidenceData')
      .lean();

    const sorted = [...zones].sort(
      (a, b) => (b.subsidenceData?.averageRate ?? 0) - (a.subsidenceData?.averageRate ?? 0)
    );

    const maxRate = sorted.length ? sorted[0].subsidenceData?.averageRate ?? 0 : 0;
    const criticalCount = zones.filter((zone) => zone.riskLevel === 'critical').length;
    const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const template = emailTemplates.proDigest(user, {
      monthLabel,
      maxRate: `${Number(maxRate).toFixed(1)} mm/yr`,
      criticalCount,
      zoneCount: zones.length,
      zones: sorted.slice(0, 8).map((zone) => ({
        name: zone.zoneName?.en || zone.zoneId,
        rate: Number(zone.subsidenceData?.averageRate ?? 0).toFixed(1),
        level: zone.riskLevel
      }))
    });

    const result = await sendEmail(user.email, template);

    res.json({
      success: true,
      data: { sent: Boolean(result.success), email: user.email, monthLabel }
    });
  } catch (error) {
    console.error('Digest email error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not send the report', hi: 'रिपोर्ट भेजी नहीं जा सकी' } }
    });
  }
});

// GET /api/subscription/invoices — every paid receipt of the signed-in user
router.get('/invoices', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const payments = ((user.subscription && user.subscription.payments) || [])
      .filter((entry) => entry.status === 'paid')
      .slice()
      .reverse();

    res.json({
      success: true,
      data: {
        invoices: payments.map((payment) => receiptPayload(user, payment)),
        count: payments.length,
        currency: billing.currency,
        taxNote: billing.taxNote,
        seller: billing.seller()
      }
    });
  } catch (error) {
    console.error('Invoice list error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not load receipts', hi: 'रसीदें लोड नहीं हो सकीं' } }
    });
  }
});

// GET /api/subscription/invoices/:invoiceNo — one receipt (invoice no or payment id)
// GET /api/subscription/receipts/public/:invoiceNo?t=<token> — login-free receipt
// The token is an unguessable HMAC of the invoice number, so the same link works
// from an email, from the Android app's browser and from the website — even
// when the user is not signed in on that device.
router.get('/receipts/public/:invoiceNo', async (req, res) => {
  try {
    const invoiceNo = String(req.params.invoiceNo || '').trim();

    if (!billing.isValidReceiptToken(invoiceNo, req.query.t)) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_RECEIPT_LINK',
          message: { en: 'This receipt link is not valid', hi: 'यह रसीद लिंक मान्य नहीं है' }
        }
      });
    }

    const user = await User.findOne({ 'subscription.payments.invoiceNo': invoiceNo });
    const payments = (user && user.subscription && user.subscription.payments) || [];
    const payment = payments.find((entry) => entry.invoiceNo === invoiceNo);

    if (!payment) {
      return res.status(404).json({
        success: false,
        error: { code: 'INVOICE_NOT_FOUND', message: { en: 'Receipt not found', hi: 'रसीद नहीं मिली' } }
      });
    }

    res.json({ success: true, data: { invoice: receiptPayload(user, payment), public: true } });
  } catch (error) {
    console.error('Public receipt error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not load the receipt', hi: 'रसीद लोड नहीं हो सकी' } }
    });
  }
});

// POST /api/subscription/webhook — Razorpay server-to-server confirmation.
// Signature = HMAC-SHA256(raw request body, RAZORPAY_WEBHOOK_SECRET), sent in
// the `x-razorpay-signature` header. This is what activates a plan (and emails
// the receipt) when the buyer closes the browser before the callback runs.
router.post('/webhook', async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.warn('Razorpay webhook ignored: RAZORPAY_WEBHOOK_SECRET is not set');
    return res.status(503).json({
      success: false,
      error: { code: 'WEBHOOK_NOT_CONFIGURED', message: { en: 'Webhook secret is not configured', hi: 'वेबहुक सीक्रेट सेट नहीं है' } }
    });
  }

  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const signatureValid =
    signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expected, 'utf8'));

  if (!signatureValid) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_SIGNATURE', message: { en: 'Invalid webhook signature', hi: 'अमान्य वेबहुक हस्ताक्षर' } }
    });
  }

  const event = req.body?.event;
  const payload = req.body?.payload || {};

  // Store the delivery before processing so a failure can always be replayed.
  const webhookRecord = await billingStore.recordWebhookEvent({
    providerEventId: req.headers['x-razorpay-event-id'] ? String(req.headers['x-razorpay-event-id']) : null,
    eventType: String(event || 'unknown'),
    signature,
    signatureValid: true,
    headers: {
      'x-razorpay-signature': signature,
      'x-razorpay-event-id': req.headers['x-razorpay-event-id'] || null,
      'user-agent': req.headers['user-agent'] || null
    },
    payload: req.body
  });

  try {
    if (event !== 'payment_link.paid' && event !== 'payment.captured') {
      await billingStore.markWebhookProcessed({ id: webhookRecord?.id || null, action: 'ignored-event' });
      return res.json({ success: true, event, ignored: true });
    }

    const link = payload.payment_link?.entity || null;
    const payment = payload.payment?.entity || null;
    const notes = link?.notes || payment?.notes || {};
    const userId = notes.userId;

    if (!userId) {
      await billingStore.markWebhookProcessed({ id: webhookRecord?.id || null, action: 'ignored-missing-user' });
      return res.json({ success: true, event, ignored: 'missing-user' });
    }

    const user = await User.findById(userId);
    if (!user) {
      await billingStore.markWebhookProcessed({ id: webhookRecord?.id || null, action: 'ignored-user-not-found' });
      return res.json({ success: true, event, ignored: 'user-not-found' });
    }

    const catalogPlan = PLANS[notes.plan] && notes.plan !== 'free' ? notes.plan : null;
    const pendingPlan =
      PLANS[user.subscription?.plan] && user.subscription.plan !== 'free' ? user.subscription.plan : 'pro';
    const plan = catalogPlan || pendingPlan;
    const period =
      notes.period === 'yearly' || (!notes.period && user.subscription?.period === 'yearly') ? 'yearly' : 'monthly';

    const result = await activateSubscription(user, {
      plan,
      period,
      paymentId: payment?.id || link?.payment_id || null,
      paymentLinkId: link?.id || user.subscription?.paymentLinkId || null,
      amountPaise: payment?.amount || link?.amount_paid || link?.amount || PLANS[plan].price[period] * PAISE,
      method: payment?.method || null,
      paidAt: payment?.created_at ? new Date(payment.created_at * 1000) : new Date()
    });

    if (result.activated) {
      await sendReceipt(user, receiptPayload(user, result.payment));

      // Ledger mirror (Postgres) for the server-to-server confirmation path.
      const mirrored = await mirrorPayment({
        user,
        payment: result.payment,
        source: 'webhook',
        providerPayload: payment || link,
        methodDetail: payment ? instrumentDetail(payment) : null,
        referenceId: link?.reference_id || notes.referenceId || null,
        ip: req.ip,
        userAgent: req.headers['user-agent'] || null
      });

      await billingStore.markWebhookProcessed({
        id: webhookRecord?.id || null,
        paymentRowId: mirrored?.payment?.id || null,
        action: 'subscription.activated'
      });

      await billingStore.markCheckoutSession({
        linkId: link?.id || user.subscription?.paymentLinkId || null,
        referenceId: link?.reference_id || notes.referenceId || null,
        status: 'paid',
        paidAt: result.payment?.paidAt,
        payload: link
      });
    } else {
      await billingStore.markWebhookProcessed({
        id: webhookRecord?.id || null,
        action: result.duplicate ? 'already-applied' : 'no-action'
      });
    }

    res.json({
      success: true,
      event,
      activated: result.activated,
      duplicate: result.duplicate,
      invoiceNo: result.payment?.invoiceNo || null
    });
  } catch (error) {
    console.error('Razorpay webhook error:', error.message);
    await billingStore.markWebhookProcessed({
      id: webhookRecord?.id || null,
      action: 'failed',
      error: String(error.message || 'webhook failed').slice(0, 500)
    });
    res.status(500).json({
      success: false,
      error: { code: 'WEBHOOK_FAILED', message: { en: 'Webhook processing failed', hi: 'वेबहुक प्रोसेस नहीं हो सका' } }
    });
  }
});

// GET /api/subscription/invoices/:invoiceNo — one receipt (invoice no or payment id)
router.get('/invoices/:invoiceNo', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const reference = String(req.params.invoiceNo || '').trim();
    const payments = (user.subscription && user.subscription.payments) || [];
    const payment = payments.find(
      (entry) => entry.invoiceNo === reference || (entry.paymentId && entry.paymentId === reference)
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        error: { code: 'INVOICE_NOT_FOUND', message: { en: 'Receipt not found', hi: 'रसीद नहीं मिली' } }
      });
    }

    res.json({
      success: true,
      data: { invoice: receiptPayload(user, payment), subscription: subscriptionPayload(user) }
    });
  } catch (error) {
    console.error('Invoice detail error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not load the receipt', hi: 'रसीद लोड नहीं हो सकी' } }
    });
  }
});

module.exports = router;



