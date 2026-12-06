const express = require('express');
const User = require('../models/User');
const RiskZone = require('../models/RiskZone');
const authMiddleware = require('../middlewares/authMiddleware');
const { sendEmail, emailTemplates } = require('../services/emailService');

const router = express.Router();

/**
 * JhariaWatch Pro / Builder subscriptions.
 *
 * Payments run through Razorpay *Payment Links*: the backend opens a hosted
 * checkout page, the app opens it in the system browser and then polls
 * /status (or calls /verify) once the user comes back. This keeps the app free
 * of a native payment SDK while still being a real, PCI-safe Razorpay flow.
 *
 * Required environment variables (set on Render):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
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
    price: { monthly: 99, yearly: 799 },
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

const subscriptionPayload = (user) => {
  const sub = (user?.subscription && (user.subscription.toObject?.() || user.subscription)) || {};
  return {
    plan: sub.plan || 'free',
    status: sub.status || 'active',
    period: sub.period || 'monthly',
    startedAt: sub.startedAt || null,
    expiresAt: sub.expiresAt || null,
    reportFrequency: sub.reportFrequency || 'off',
    amountPaid: sub.amountPaid || 0,
    isPro: isActiveSubscriber(user),
    planName: PLANS[sub.plan || 'free']?.name || PLANS.free.name,
    planFeatures: PLANS[sub.plan || 'free']?.features || PLANS.free.features
  };
};

const activateSubscription = async (user, { plan, period, paymentId, paymentLinkId, amountPaid }) => {
  const days = period === 'yearly' ? 365 : 30;
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + days * DAY_MS);

  user.subscription = {
    ...(user.subscription ? user.subscription.toObject?.() || user.subscription : {}),
    plan,
    status: 'active',
    period,
    provider: 'razorpay',
    paymentId: paymentId || null,
    paymentLinkId: paymentLinkId || user.subscription?.paymentLinkId || null,
    amountPaid: Math.round(Number(amountPaid || 0) / PAISE),
    startedAt,
    expiresAt,
    reportFrequency: plan === 'builder' ? 'weekly' : 'monthly'
  };
  await user.save();
  return user;
};

const sendReceipt = async (user) => {
  try {
    const sub = (user.subscription && (user.subscription.toObject?.() || user.subscription)) || {};
    const plan = PLANS[sub.plan] || PLANS.pro;
    const template = emailTemplates.subscriptionReceipt(user, {
      planName: plan.name.en,
      amount: sub.amountPaid || plan.price[sub.period || 'monthly'],
      period: sub.period === 'yearly' ? 'Yearly' : 'Monthly',
      expiresAt: sub.expiresAt
        ? new Date(sub.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '—'
    });
    await sendEmail(user.email, template);
  } catch (error) {
    console.error('Subscription receipt email failed:', error.message);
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

    res.json({ success: true, data: { subscription: subscriptionPayload(user), configured: isConfigured() } });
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
    const link = await razorpayRequest('/payment_links', {
      method: 'POST',
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        accept_partial: false,
        description: `JhariaWatch ${plan.name.en} (${period})`,
        customer: {
          name: user.name,
          email: user.email,
          contact: normalizePhone(user.phone)
        },
        notify: { email: true, sms: false },
        reminder_enable: true,
        notes: { userId: String(user._id), plan: planId, period },
        callback_url: `${process.env.APP_DEEPLINK_BASE || 'https://jhariawatch.chakravega.com'}/pro?status=success`,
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

    res.json({
      success: true,
      data: {
        paymentLinkId: link.id,
        shortUrl: link.short_url,
        amount: plan.price[period],
        currency: 'INR',
        plan: planId,
        period,
        keyId: process.env.RAZORPAY_KEY_ID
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
    let amountPaid = (pending.amountPaid || 0) * PAISE;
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
      amountPaid = link.amount_paid || link.amount || amountPaid;
      plan = link.notes?.plan || plan;
      period = link.notes?.period || period;
    } else if (razorpayPaymentId) {
      const payment = await razorpayRequest(`/payments/${razorpayPaymentId}`);
      paid = payment.status === 'captured' || payment.status === 'authorized';
      plan = payment.notes?.plan || plan;
      period = payment.notes?.period || period;
      amountPaid = payment.amount || amountPaid;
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
    await activateSubscription(user, { plan: validPlan, period, paymentId, paymentLinkId, amountPaid });
    await sendReceipt(user);

    res.json({ success: true, data: { subscription: subscriptionPayload(user) } });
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

module.exports = router;

