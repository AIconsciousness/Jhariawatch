import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { subscriptionAPI } from '../services/api';
import { BUSINESS, formatINR, supportMailto } from '../config/business';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import HeroAtmosphere from '../components/HeroAtmosphere';
import {
  SketchArrowRight,
  SketchBadge,
  SketchCard,
  SketchCheck,
  SketchChevronDown,
  SketchClose,
  SketchDocument,
  SketchHazard,
  SketchLock,
  SketchMail,
  SketchPeople,
  SketchReceipt,
  SketchRefresh,
  SketchShield,
  SketchSparkle,
  SketchStar
} from '../components/SketchIcons';

const PENDING_LINK_KEY = 'jw_pending_payment_link';

/**
 * Offline copy of the catalogue served by GET /api/subscription/plans.
 * Used only when the API is unreachable so the price list is always visible.
 */
const FALLBACK_PLANS = [
  {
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
  {
    id: 'pro',
    name: { en: 'Pro', hi: 'प्रो' },
    tagline: { en: 'For students, researchers & homeowners', hi: 'छात्र, शोधकर्ता और मकान मालिक' },
    // TEST PRICE — mirrors PLANS.pro in backend/src/routes/subscriptionRoutes.js.
    // Public price was ₹99 / ₹799; restore that line after payment testing.
    // Monthly is ₹2 for the test, yearly is 12 × ₹2.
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
  {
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
];


const COMPARISON = [
  { label: { en: 'Live risk map for every zone', hi: 'हर ज़ोन का लाइव जोखिम मैप' }, free: true, pro: true, builder: true },
  { label: { en: 'Risk at your location + alerts', hi: 'आपकी लोकेशन का जोखिम + अलर्ट' }, free: true, pro: true, builder: true },
  { label: { en: 'Damage reports & news feed', hi: 'नुकसान रिपोर्ट और न्यूज़ फ़ीड' }, free: true, pro: true, builder: true },
  { label: { en: 'Sentinel-1 history charts (24 months)', hi: 'सेंटिनल-1 इतिहास चार्ट (24 महीने)' }, free: false, pro: true, builder: true },
  { label: { en: 'Monthly subsidence digest (email)', hi: 'मासिक सबसिडेंस डाइजेस्ट (ईमेल)' }, free: false, pro: true, builder: true },
  { label: { en: 'Zone safety sheet download', hi: 'ज़ोन सेफ्टी शीट डाउनलोड' }, free: false, pro: true, builder: true },
  { label: { en: 'Priority email support', hi: 'प्राथमिकता ईमेल सहायता' }, free: false, pro: true, builder: true },
  { label: { en: 'Pre-construction land stability report (PDF)', hi: 'निर्माण-पूर्व भूमि स्थिरता रिपोर्ट (PDF)' }, free: false, pro: false, builder: true },
  { label: { en: 'Whole-coalfield trend export (CSV)', hi: 'पूरे कोलफील्ड ट्रेंड एक्सपोर्ट (CSV)' }, free: false, pro: false, builder: true },
  { label: { en: 'Weekly digest + monthly deep-dive', hi: 'साप्ताहिक डाइजेस्ट + मासिक डीप-डाइव' }, free: false, pro: false, builder: true },
  { label: { en: 'Up to 3 team logins', hi: '3 टीम लॉगिन तक' }, free: false, pro: false, builder: true },
  { label: { en: 'Same-day support (Mon–Sat)', hi: 'उसी दिन सहायता (सोम–शनि)' }, free: false, pro: false, builder: true }
];

const SITE_CLARITY = [
  {
    icon: SketchCard,
    title: { en: 'Digital delivery, no shipping', hi: 'डिजिटल डिलीवरी, कोई शिपिंग नहीं' },
    body: {
      en: 'Your plan is unlocked on the account you are signed in with, usually within seconds of a successful payment. Nothing physical is produced, couriered or delivered.',
      hi: 'भुगतान सफल होते ही आपके खाते में प्लान खुल जाता है। कोई भौतिक वस्तु नहीं बनती, कूरियर या डिलीवर नहीं होती।'
    }
  },
  {
    icon: SketchShield,
    title: { en: 'Secure Razorpay checkout', hi: 'सुरक्षित रेज़रपे चेकआउट' },
    body: {
      en: `Payment happens on ${BUSINESS.paymentPartner}'s PCI-DSS compliant page. We only receive a payment reference — never your card, UPI PIN or bank password.`,
      hi: `भुगतान ${BUSINESS.paymentPartner} के PCI-DSS अनुरूप पेज पर होता है। हमें केवल भुगतान संदर्भ मिलता है — कार्ड, UPI पिन या बैंक पासवर्ड कभी नहीं।`
    }
  },
  {
    icon: SketchRefresh,
    title: { en: 'No auto-renewal', hi: 'कोई ऑटो-रिन्यूअल नहीं' },
    body: {
      en: 'We do not save a mandate and never debit you automatically. 30-day or 365-day access, renewed only when you choose.',
      hi: 'हम मेंडेट सेव या स्वतः भुगतान नहीं करते। 30 या 365 दिन की पहुँच, रिन्यू केवल आपकी सहमति से।'
    }
  },
  {
    icon: SketchReceipt,
    title: { en: 'Receipts & GST invoices', hi: 'रसीद और GST इनवॉइस' },
    body: {
      en: `A receipt is emailed automatically. GST invoices for companies and institutions are issued on request within ${BUSINESS.responseTime}.`,
      hi: `रसीद स्वतः ईमेल होती है। कंपनियों/संस्थानों के लिए GST इनवॉइस अनुरोध पर ${BUSINESS.responseTime} में जारी होता है।`
    }
  }
];

const FAQS = [
  {
    q: { en: 'Is JhariaWatch a software subscription?', hi: 'क्या JhariaWatch एक सॉफ्टवेयर सदस्यता है?' },
    a: {
      en: 'Yes. JhariaWatch is a Software-as-a-Service (SaaS) product: you subscribe to a web dashboard plus the Android app. Nothing is manufactured, shipped or delivered physically — access is unlocked on your existing account within seconds of a successful payment.',
      hi: 'हाँ। JhariaWatch एक SaaS (सॉफ्टवेयर एज़-अ-सर्विस) उत्पाद है — वेब डैशबोर्ड और Android ऐप की सदस्यता। कोई भौतिक सामान नहीं बनता या भेजा जाता; भुगतान सफल होते ही आपके खाते में सुविधाएँ तुरंत खुल जाती हैं।'
    }
  },
  {
    q: { en: 'How do I pay?', hi: 'भुगतान कैसे करें?' },
    a: {
      en: `Payments are collected by ${BUSINESS.paymentPartner} through their secure hosted checkout — UPI, debit/credit cards, netbanking and wallets are supported. You choose a plan, the ${BUSINESS.paymentPartner} page opens, and the plan activates as soon as the payment succeeds. We never see or store your card number.`,
      hi: `भुगतान ${BUSINESS.paymentPartner} के सुरक्षित चेकआउट से होता है — UPI, डेबिट/क्रेडिट कार्ड, नेटबैंकिंग और वॉलेट। प्लान चुनें, ${BUSINESS.paymentPartner} पेज खुलेगा और भुगतान सफल होते ही प्लान सक्रिय हो जाएगा। आपके कार्ड का विवरण हम कभी सेव नहीं करते।`
    }
  },
  {
    q: { en: 'Does the subscription renew automatically?', hi: 'क्या सदस्यता अपने आप रिन्यू होती है?' },
    a: {
      en: 'No. There is no auto-debit and no saved mandate. A monthly plan runs for 30 days and a yearly plan for 365 days from the date of payment; you renew manually whenever you want to continue.',
      hi: 'नहीं। कोई ऑटो-डेबिट या मेंडेट सेव नहीं होता। मासिक प्लान भुगतान की तारीख से 30 दिन और वार्षिक प्लान 365 दिन चलता है; आगे जारी रखने के लिए आप स्वयं रिन्यू करते हैं।'
    }
  },
  {
    q: { en: 'How do I cancel, and will I get a refund?', hi: 'रद्द कैसे करें और रिफंड मिलेगा?' },
    a: {
      en: `You can cancel anytime from this page (My plan → Cancel subscription) or by emailing ${BUSINESS.supportEmail}. Paid features stay active until the end of the period you already paid for and there is no cancellation fee. Refunds follow our Refund & Cancellation Policy — a full refund is available when you ask within ${BUSINESS.refundWindowDays} days of the payment and the paid features have not been used.`,
      hi: `आप कभी भी इस पेज से (मेरा प्लान → सदस्यता रद्द करें) या ${BUSINESS.supportEmail} पर ईमेल करके रद्द कर सकते हैं। भुगतान की गई अवधि तक सुविधाएँ चालू रहती हैं और कोई रद्दीकरण शुल्क नहीं है। रिफंड हमारी रिफंड और रद्दीकरण नीति के अनुसार — भुगतान के ${BUSINESS.refundWindowDays} दिन के भीतर और सुविधाओं का उपयोग न होने पर पूरा रिफंड।`
    }
  },
  {
    q: { en: 'Can I get a GST invoice?', hi: 'GST इनवॉइस मिल सकता है?' },
    a: {
      en: `Yes. A payment receipt is emailed automatically, and a GST invoice is issued on request for both monthly and yearly plans. Email ${BUSINESS.supportEmail} with your payment id (starting with pay_ or plink_) and GSTIN; we usually reply within ${BUSINESS.responseTime}.`,
      hi: `हाँ। भुगतान रसीद अपने आप ईमेल होती है और अनुरोध पर मासिक/वार्षिक दोनों प्लान के लिए GST इनवॉइस जारी होता है। अपना payment id (pay_ या plink_) और GSTIN लेकर ${BUSINESS.supportEmail} पर लिखें — सामान्यतः ${BUSINESS.responseTime} में उत्तर।`
    }
  },
  {
    q: { en: 'Money was debited but the plan is still free. What now?', hi: 'पैसे कट गए लेकिन प्लान फ्री ही है?' },
    a: {
      en: `Reopen this page while signed in — we re-check the payment status with ${BUSINESS.paymentPartner} automatically. If it still does not activate, email ${BUSINESS.supportEmail} with the payment id; we will either activate the plan manually or refund the amount. Failed payments are reversed by the bank in 5–7 working days.`,
      hi: `लॉगिन रहते हुए यह पेज दोबारा खोलें — हम ${BUSINESS.paymentPartner} से भुगतान स्थिति स्वतः जाँचते हैं। फिर भी सक्रिय न हो तो payment id के साथ ${BUSINESS.supportEmail} पर लिखें; हम मैन्युअल रूप से सक्रिय करेंगे या राशि वापस करेंगे। असफल भुगतान बैंक द्वारा 5–7 कार्यदिवस में वापस हो जाते हैं।`
    }
  },
  {
    q: { en: 'Does the Android app include the same features?', hi: 'Android ऐप में भी वही सुविधाएँ मिलती हैं?' },
    a: {
      en: 'Yes. One subscription covers both the website and the Android app — sign in with the same account. The app is JhariaWatch 1.2.0 and shows the same plan, digests and reports.',
      hi: 'हाँ। एक ही सदस्यता वेबसाइट और Android ऐप दोनों पर लागू होती है — उसी खाते से साइन इन करें। ऐप JhariaWatch 1.2.0 है और वही प्लान, डाइजेस्ट और रिपोर्ट दिखाता है।'
    }
  },
  {
    q: { en: 'Do institutions and government teams get special billing?', hi: 'संस्थानों और सरकारी टीमों के लिए अलग बिलिंग?' },
    a: {
      en: `The Builder & Institution plan includes up to 3 team logins and same-day support. For purchase orders, annual invoicing or more than 3 seats, write to ${BUSINESS.supportEmail} and we will send a custom quote and a ${BUSINESS.paymentPartner} payment link.`,
      hi: `बिल्डर और संस्थान प्लान में 3 टीम लॉगिन और उसी दिन सहायता शामिल है। परचेज़ ऑर्डर, वार्षिक इनवॉइस या 3 से अधिक सीट के लिए ${BUSINESS.supportEmail} पर लिखें — हम कस्टम कोटेशन और ${BUSINESS.paymentPartner} पेमेंट लिंक भेजेंगे।`
    }
  }
];

const formatDate = (value, hi = false) => {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch (error) {
    return '—';
  }
};

const supportFallback = (hi) =>
  hi
    ? `भुगतान सेवा अभी सक्रिय हो रही है। कृपया ${BUSINESS.supportEmail} पर लिखें — हम सीधा पेमेंट लिंक भेज देंगे।`
    : `Online payments are being activated right now. Write to ${BUSINESS.supportEmail} and we will send you a direct payment link.`;

const Pricing = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const hi = language === 'hi';
  const pick = (value) => (value && typeof value === 'object' ? value[language] || value.en : value);

  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [period, setPeriod] = useState('monthly');
  const [status, setStatus] = useState(null);
  const [busyPlan, setBusyPlan] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [pendingLink, setPendingLink] = useState(() => localStorage.getItem(PENDING_LINK_KEY) || '');
  const [cancelling, setCancelling] = useState(false);
  const [digestBusy, setDigestBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const verifyAttempted = useRef('');

  const isActive = Boolean(status?.isPro);
  const periodLabel = period === 'yearly' ? (hi ? 'वार्षिक' : 'yearly') : (hi ? 'मासिक' : 'monthly');

  useEffect(() => {
    const previous = document.title;
    document.title = hi
      ? 'JhariaWatch प्रो — प्राइसिंग और प्लान (SaaS सदस्यता)'
      : 'JhariaWatch Pro — Pricing & plans (SaaS subscription)';
    return () => { document.title = previous; };
  }, [hi]);

  // Public plan catalogue (falls back to the local copy when offline)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await subscriptionAPI.getPlans();
        if (!alive) return;
        const data = response.data?.data || {};
        if (Array.isArray(data.plans) && data.plans.length) setPlans(data.plans);
      } catch (error) {
        console.warn('Plan catalogue unavailable, using local copy:', error?.message);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Signed-in user's current plan
  const loadStatus = useCallback(async () => {
    if (!user) {
      setStatus(null);
      return;
    }
    try {
      const response = await subscriptionAPI.getStatus();
      setStatus(response.data?.data?.subscription || null);
    } catch (error) {
      console.warn('Subscription status failed:', error?.message);
    }
  }, [user]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Paid invoices (receipts) — same ledger the backend emails and the app shows
  const loadInvoices = useCallback(async () => {
    if (!user) {
      setInvoices([]);
      return;
    }
    try {
      const response = await subscriptionAPI.getInvoices();
      const list = response.data?.data?.invoices;
      setInvoices(Array.isArray(list) ? list : []);
    } catch (error) {
      console.warn('Invoice history unavailable:', error?.message);
    }
  }, [user]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const confirmPayment = useCallback(async (linkId, paymentId) => {
    const response = await subscriptionAPI.verify({
      paymentLinkId: linkId,
      ...(paymentId ? { razorpayPaymentId: paymentId } : {})
    });
    const subscription = response.data?.data?.subscription || null;
    const invoice = response.data?.data?.invoice || null;
    if (subscription) setStatus(subscription);
    if (invoice) {
      setInvoices((previous) => [invoice, ...previous.filter((entry) => entry.invoiceNo !== invoice.invoiceNo)]);
    }
    localStorage.removeItem(PENDING_LINK_KEY);
    setPendingLink('');
    setNotice({
      type: 'success',
      title: hi ? 'भुगतान सफल — प्लान सक्रिय है' : 'Payment successful — your plan is active',
      invoiceNo: invoice?.invoiceNo || null,
      message: hi
        ? `${subscription?.planName?.hi || subscription?.planName?.en || 'Pro'} प्लान सक्रिय है${subscription?.expiresAt ? ` (${formatDate(subscription.expiresAt, true)} तक)` : ''}. इनवॉइस${invoice?.invoiceNo ? ` ${invoice.invoiceNo}` : ''} आपके ईमेल पर भेज दिया गया है।`
        : `Your ${subscription?.planName?.en || 'Pro'} plan is active${subscription?.expiresAt ? ` until ${formatDate(subscription.expiresAt)}` : ''}. Invoice${invoice?.invoiceNo ? ` ${invoice.invoiceNo}` : ''} has been emailed to you.`
    });
    return subscription;
  }, [hi]);

  // Returning from Razorpay: callback_url = /pro?status=success&razorpay_payment_link_id=...
  // If that redirect never lands (wrong host, closed tab, a payment made on the
  // phone through the QR), the link id is still in localStorage — so an ordinary
  // visit to /pro re-checks it once and activates the plan by itself.
  useEffect(() => {
    if (!user) return undefined;
    const params = new URLSearchParams(window.location.search);
    const razorpayLinkId = params.get('razorpay_payment_link_id') || '';
    const returned = params.get('status') || params.get('razorpay_payment_link_status') || '';
    const stored = localStorage.getItem(PENDING_LINK_KEY) || '';
    // No Razorpay params means this is a background re-check: stay quiet unless a
    // payment really did go through.
    const silent = !razorpayLinkId && !returned;
    const linkId = razorpayLinkId || stored;
    if (!linkId || verifyAttempted.current === linkId) return undefined;

    verifyAttempted.current = linkId;
    const paymentId = params.get('razorpay_payment_id') || '';
    let alive = true;

    (async () => {
      setVerifying(true);
      try {
        await confirmPayment(linkId, paymentId);
      } catch (error) {
        if (!alive) return;
        const code = error.response?.data?.error?.code;
        const apiMessage = error.response?.data?.error?.message;
        const readable = typeof apiMessage === 'string' ? apiMessage : pick(apiMessage);
        if (code === 'PAYMENT_PENDING') {
          setPendingLink(linkId);
          if (!silent) {
            setNotice({
              type: 'pending',
              title: hi ? 'भुगतान अभी पूरा नहीं हुआ' : 'Payment is not completed yet',
              message: hi
                ? 'अगर आपने अभी भुगतान किया है तो एक मिनट बाद "भुगतान जाँचें" दबाएँ।'
                : 'If you have just finished paying, wait a minute and press “Check payment status”.'
            });
          }
        } else if (code === 'PAYMENTS_NOT_CONFIGURED') {
          if (!silent) {
            setNotice({
              type: 'info',
              title: hi ? 'भुगतान सेवा सक्रिय हो रही है' : 'Online payments are being activated',
              message: readable || supportFallback(hi)
            });
          }
        } else if (silent) {
          // Background re-check of an old attempt — never shout about it.
          console.warn('Pending payment re-check failed:', code || error?.message);
        } else {
          setNotice({
            type: 'error',
            title: hi ? 'भुगतान की पुष्टि नहीं हो सकी' : 'Could not confirm the payment',
            message: `${readable || (hi ? 'एक मिनट बाद फिर प्रयास करें।' : 'Please retry in a minute.')} ${hi ? 'सहायता:' : 'Support:'} ${BUSINESS.supportEmail}`
          });
        }
      } finally {
        if (alive) {
          setVerifying(false);
          // Keep the ?razorpay_… params in the URL only when we still have to show
          // the buyer what happened; a silent check leaves the address bar alone.
          if (!silent) window.history.replaceState({}, '', window.location.pathname);
        }
      }
    })();

    return () => { alive = false; };
  }, [user, confirmPayment, hi]);

  const startCheckout = async (plan) => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent('/pro')}`);
      return;
    }
    setBusyPlan(plan.id);
    setNotice(null);
    try {
      const response = await subscriptionAPI.checkout({ plan: plan.id, period });
      const data = response.data?.data || {};
      if (!data.shortUrl) throw new Error('Missing payment link');
      localStorage.setItem(PENDING_LINK_KEY, data.paymentLinkId);
      setPendingLink(data.paymentLinkId);
      // Hosted Razorpay checkout — same flow as the Android app
      window.location.href = data.shortUrl;
    } catch (error) {
      const code = error.response?.data?.error?.code;
      const apiMessage = error.response?.data?.error?.message;
      const readable = typeof apiMessage === 'string' ? apiMessage : pick(apiMessage);
      if (code === 'PAYMENTS_NOT_CONFIGURED') {
        setNotice({
          type: 'info',
          title: hi ? 'भुगतान सेवा सक्रिय हो रही है' : 'Online payments are being activated',
          message: readable || supportFallback(hi)
        });
      } else {
        setNotice({
          type: 'error',
          title: hi ? 'भुगतान शुरू नहीं हो सका' : 'Could not start the payment',
          message: `${readable || (hi ? 'कृपया फिर प्रयास करें।' : 'Please try again.')} ${hi ? 'सहायता:' : 'Support:'} ${BUSINESS.supportEmail}`
        });
      }
    } finally {
      setBusyPlan(null);
    }
  };

  const retryVerify = async () => {
    const linkId = pendingLink || localStorage.getItem(PENDING_LINK_KEY) || '';
    if (!linkId) {
      loadStatus();
      return;
    }
    setVerifying(true);
    setNotice(null);
    try {
      await confirmPayment(linkId);
    } catch (error) {
      const code = error.response?.data?.error?.code;
      const apiMessage = error.response?.data?.error?.message;
      const readable = typeof apiMessage === 'string' ? apiMessage : pick(apiMessage);
      setNotice({
        type: code === 'PAYMENT_PENDING' ? 'pending' : 'error',
        title: code === 'PAYMENT_PENDING'
          ? (hi ? 'भुगतान अभी पूरा नहीं हुआ' : 'Payment is not completed yet')
          : (hi ? 'पुष्टि नहीं हो सकी' : 'Still not confirmed'),
        message: readable || `${hi ? 'सहायता:' : 'Support:'} ${BUSINESS.supportEmail}`
      });
    } finally {
      setVerifying(false);
    }
  };

  const cancelPlan = async () => {
    const confirmed = window.confirm(
      hi
        ? 'सदस्यता रद्द करें? भुगतान की गई अवधि के अंत तक सुविधाएँ चालू रहेंगी, फिर खाता कम्युनिटी (फ्री) प्लान पर आ जाएगा।'
        : 'Cancel your subscription? Paid features stay available until the end of the period you already paid for, then the account returns to the free Community plan.'
    );
    if (!confirmed) return;
    setCancelling(true);
    setNotice(null);
    try {
      const response = await subscriptionAPI.cancel();
      setStatus(response.data?.data?.subscription || null);
      setNotice({
        type: 'info',
        title: hi ? 'सदस्यता रद्द कर दी गई' : 'Subscription cancelled',
        message: hi
          ? 'आगे कोई भुगतान नहीं लिया जाएगा। रिफंड के लिए हमारी रिफंड और रद्दीकरण नीति देखें।'
          : 'You will not be charged again. See our refund & cancellation policy if you want a refund for the current period.'
      });
    } catch (error) {
      setNotice({
        type: 'error',
        title: hi ? 'रद्द नहीं हो सका' : 'Could not cancel',
        message: `${pick(error.response?.data?.error?.message) || ''} ${hi ? 'सहायता:' : 'Support:'} ${BUSINESS.supportEmail}`
      });
    } finally {
      setCancelling(false);
    }
  };

  const sendDigest = async () => {
    setDigestBusy(true);
    setNotice(null);
    try {
      const response = await subscriptionAPI.sendDigest();
      setNotice({
        type: 'success',
        title: hi ? 'रिपोर्ट भेज दी गई' : 'Report sent',
        message: hi
          ? `आपकी सबसिडेंस रिपोर्ट ${response.data?.data?.email || user?.email} पर भेज दी गई है।`
          : `Your subsidence digest has been emailed to ${response.data?.data?.email || user?.email}.`
      });
    } catch (error) {
      setNotice({
        type: 'error',
        title: hi ? 'रिपोर्ट नहीं भेजी जा सकी' : 'Could not send the report',
        message: `${pick(error.response?.data?.error?.message) || ''} ${hi ? 'सहायता:' : 'Support:'} ${BUSINESS.supportEmail}`
      });
    } finally {
      setDigestBusy(false);
    }
  };

  const planPrice = (plan) => Number(plan?.price?.[period] ?? plan?.price?.monthly ?? 0);
  const perMonth = (plan) => {
    const yearly = Number(plan?.price?.yearly || 0);
    return yearly ? Math.round(yearly / 12) : 0;
  };
  const savingsPercent = (plan) => {
    const monthly = Number(plan?.price?.monthly || 0);
    const yearly = Number(plan?.price?.yearly || 0);
    if (!monthly || !yearly) return 0;
    return Math.max(0, Math.round(100 - (yearly / (monthly * 12)) * 100));
  };

  const yearlySavings = savingsPercent(plans.find((plan) => plan.id === 'pro') || FALLBACK_PLANS[1]);

  const noticeTone = {
    success: 'border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/30 dark:text-green-200',
    error: 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200',
    info: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/25 dark:text-emerald-200',
    pending: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/25 dark:text-amber-200'
  };

  return (
    <div className="jw-paper-grid flex min-h-screen flex-col bg-[#fbfaf6] dark:bg-gray-950">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-[#070b16] text-white">
          <HeroAtmosphere />
          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <span className="jw-stamp text-emerald-300/90">
              <SketchSparkle className="h-3.5 w-3.5" />
              {BUSINESS.productType} &bull; {hi ? 'सदस्यता बिलिंग' : 'Subscription billing'}
            </span>
            <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {hi ? 'JhariaWatch प्रो और बिल्डर प्लान' : 'JhariaWatch Pro & Builder plans'}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {hi
                ? 'सैटेलाइट आधारित सबसिडेंस निगरानी का सॉफ्टवेयर सब्सक्रिप्शन — वेब डैशबोर्ड और Android ऐप, दोनों के लिए एक ही खाता। UPI, कार्ड या नेटबैंकिंग से सुरक्षित भुगतान। कोई भौतिक सामान नहीं भेजा जाता।'
                : 'A software subscription for satellite-based subsidence monitoring — one account for both the web dashboard and the Android app. Pay securely with UPI, cards or netbanking. Nothing physical is shipped.'}
            </p>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2"><SketchBadge className="h-4 w-4 text-emerald-300" />{hi ? 'भुगतान के तुरंत बाद सक्रिय' : 'Activated right after payment'}</li>
              <li className="flex items-center gap-2"><SketchCheck className="h-4 w-4 text-emerald-300" />{hi ? 'कभी भी रद्द करें, कोई शुल्क नहीं' : 'Cancel anytime, no fee'}</li>
              <li className="flex items-center gap-2"><SketchLock className="h-4 w-4 text-emerald-300" />{hi ? 'Razorpay सुरक्षित चेकआउट' : 'Razorpay secure checkout'}</li>
            </ul>
            <p className="mt-6 max-w-2xl text-xs text-slate-500">
              {hi ? 'सभी कीमतें INR में, लागू करों सहित।' : 'All prices are in INR and include applicable taxes.'}
            </p>
          </div>
        </section>

        {/* Status / error notice */}
        {notice && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
            <div className={`rounded-[14px] border border-dashed p-4 flex items-start gap-3 ${noticeTone[notice.type] || noticeTone.info}`}>
              {notice.type === 'success' ? <SketchBadge className="w-5 h-5 mt-0.5 flex-shrink-0" />
                : notice.type === 'error' ? <SketchHazard className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  : notice.type === 'pending' ? <SketchRefresh className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    : <SketchMail className="w-5 h-5 mt-0.5 flex-shrink-0" />}
              <div className="flex-1">
                <p className="font-semibold">{notice.title}</p>
                <p className="text-sm mt-1 leading-relaxed">{notice.message}</p>
                {notice.invoiceNo && (
                  <Link
                    to={`/receipt/${encodeURIComponent(notice.invoiceNo)}`}
                    className="inline-flex items-center gap-1.5 mt-2 text-sm font-bold underline underline-offset-2 hover:opacity-80"
                  >
                    <SketchReceipt className="w-4 h-4" />
                    {hi ? `रसीद देखें / प्रिंट करें (${notice.invoiceNo})` : `View / print receipt (${notice.invoiceNo})`}
                  </Link>
                )}
              </div>
              <button onClick={() => setNotice(null)} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
                <SketchClose className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Verifying spinner */}
        {verifying && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
            <div className="flex items-center gap-3 rounded-[14px] border border-dashed border-emerald-300 bg-emerald-50/70 p-4 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/25 dark:text-emerald-200">
              <span className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium">
                {hi ? 'Razorpay से भुगतान की पुष्टि की जा रही है…' : 'Confirming your payment with Razorpay…'}
              </p>
            </div>
          </div>
        )}

        {/* Current subscription */}
        {user && status && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
            <div className="jw-note p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">{hi ? 'आपकी सदस्यता' : 'Your subscription'}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      {pick(status.planName) || (isActive ? 'Pro' : 'Community')}
                    </h2>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {isActive ? (hi ? 'सक्रिय' : 'Active') : (hi ? 'फ्री' : 'Free')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {isActive && status.expiresAt
                      ? `${hi ? 'वैध' : 'Valid'} ${hi ? 'तक' : 'until'} ${formatDate(status.expiresAt, hi)} · ${status.period === 'yearly' ? (hi ? 'वार्षिक' : 'Yearly') : (hi ? 'मासिक' : 'Monthly')}`
                      : (hi ? 'कम्युनिटी प्लान — हमेशा मुफ़्त' : 'Community plan — free forever')}
                  </p>
                  {status.amountPaid > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {hi ? 'अंतिम भुगतान' : 'Last payment'}: {formatINR(status.amountPaid)}
                      {status.invoiceNo && (
                        <>
                          {' · '}
                          <Link
                            to={`/receipt/${encodeURIComponent(status.invoiceNo)}`}
                            className="font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-2"
                          >
                            {hi ? 'रसीद' : 'receipt'} {status.invoiceNo}
                          </Link>
                        </>
                      )}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {isActive && (
                    <button
                      onClick={sendDigest}
                      disabled={digestBusy}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
                    >
                      <SketchMail className="w-4 h-4" />
                      {digestBusy ? (hi ? 'भेजा जा रहा है…' : 'Sending…') : (hi ? 'अभी रिपोर्ट ईमेल करें' : 'Email my digest now')}
                    </button>
                  )}
                  <button
                    onClick={retryVerify}
                    disabled={verifying}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition disabled:opacity-60"
                  >
                    <SketchRefresh className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                    {hi ? 'भुगतान जाँचें' : 'Check payment status'}
                  </button>
                  {isActive && (
                    <button
                      onClick={cancelPlan}
                      disabled={cancelling}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-60"
                    >
                      <SketchClose className="w-4 h-4" />
                      {cancelling ? (hi ? 'रद्द हो रहा है…' : 'Cancelling…') : (hi ? 'सदस्यता रद्द करें' : 'Cancel subscription')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Invoices & receipts */}
        {user && invoices.length > 0 && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
            <div className="jw-note p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SketchReceipt className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {hi ? 'इनवॉइस और रसीदें' : 'Invoices & receipts'}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-gray-500">
                  {hi ? `${invoices.length} भुगतान` : `${invoices.length} payment${invoices.length > 1 ? 's' : ''}`}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {hi
                  ? 'हर भुगतान की रसीद ईमेल पर भी भेजी जाती है। यहाँ से कभी भी खोलें या PDF में सहेजें।'
                  : 'Every payment receipt is also emailed to you. Open any of them here, or save it as a PDF.'}
              </p>
              <div className="mt-4 divide-y divide-dashed divide-slate-200 dark:divide-gray-800">
                {invoices.slice(0, 6).map((invoice) => (
                  <div
                    key={invoice.invoiceNo || invoice.paymentId}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {pick(invoice.planName)} · {invoice.period === 'yearly' ? (hi ? 'वार्षिक' : 'Yearly') : (hi ? 'मासिक' : 'Monthly')}
                      </p>
                      <p className="text-xs text-gray-500 font-mono">
                        {invoice.invoiceNo} · {formatDate(invoice.paidAt, hi)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{formatINR(invoice.amount)}</span>
                      <Link
                        to={`/receipt/${encodeURIComponent(invoice.invoiceNo || invoice.paymentId)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                      >
                        <SketchDocument className="w-3.5 h-3.5" />
                        {hi ? 'देखें' : 'View'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Plans */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {hi ? 'अपना प्लान चुनें' : 'Choose your plan'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {hi
                  ? 'हर प्लान में वेब डैशबोर्ड और Android ऐप शामिल है। कभी भी अपग्रेड या रिन्यू करें।'
                  : 'Every plan covers the web dashboard and the Android app. Upgrade or renew whenever you want.'}
              </p>
            </div>
            <div className="inline-flex self-start rounded-xl border border-slate-300 bg-white p-1 shadow-[2px_2px_0_rgba(15,23,42,0.05)] dark:border-gray-700 dark:bg-gray-900 sm:self-auto">
              <button
                onClick={() => setPeriod('monthly')}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${period === 'monthly' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-gray-600 dark:text-gray-300'}`}
              >
                {hi ? 'मासिक' : 'Monthly'}
              </button>
              <button
                onClick={() => setPeriod('yearly')}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${period === 'yearly' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-gray-600 dark:text-gray-300'}`}
              >
                {yearlySavings > 0
                  ? (hi ? `वार्षिक (${yearlySavings}% बचत)` : `Yearly (save ${yearlySavings}%)`)
                  : (hi ? 'वार्षिक' : 'Yearly')}
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => {
              const price = planPrice(plan);
              const isCurrent = status?.plan === plan.id && (plan.id === 'free' ? !isActive : isActive);
              return (
                <div
                  key={plan.id}
                  className={`jw-note jw-note-hover relative flex flex-col p-6 ${plan.id === 'pro' ? 'jw-note-accent' : ''}`}
                >
                  {plan.id === 'pro' && (
                    <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white shadow-[2px_2px_0_rgba(15,23,42,0.12)]">
                      <SketchStar className="w-3 h-3" /> {hi ? 'सबसे लोकप्रिय' : 'Most popular'}
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{pick(plan.name)}</h3>
                  <p className="text-sm font-medium text-emerald-600 dark:text-emerald-300 mt-1">{pick(plan.tagline)}</p>
                  <div className="mt-5 flex items-end gap-1">
                    <span className="text-4xl font-extrabold text-gray-900 dark:text-white">{formatINR(price)}</span>
                    <span className="text-sm text-gray-500 pb-1">
                      / {price === 0 ? (hi ? 'हमेशा' : 'forever') : periodLabel}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 min-h-[18px]">
                    {price === 0
                      ? (hi ? 'क्रेडिट कार्ड की ज़रूरत नहीं' : 'No card required')
                      : period === 'yearly'
                        ? savingsPercent(plan) > 0
                          ? `${formatINR(perMonth(plan))}${hi ? '/माह के बराबर' : '/mo equivalent'} · ${hi ? 'बचत' : 'save'} ${savingsPercent(plan)}%`
                          : `${formatINR(price)}${hi ? '/वर्ष, 365 दिन की पहुँच' : '/year, 365 days of access'}`
                        : (hi ? '30 दिन की पहुँच, कोई ऑटो-रिन्यू नहीं' : '30 days of access, no auto-renewal')}
                  </p>
                  <p className="text-xs text-gray-500 mt-3">{pick(plan.audience)}</p>

                  <ul className="mt-5 space-y-2 text-sm text-gray-700 dark:text-gray-300 flex-1">
                    {(plan.features || []).map((feature, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <SketchCheck className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>{pick(feature)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    {plan.id === 'free' ? (
                      user ? (
                        <div className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 py-3 text-sm font-semibold text-slate-500 dark:border-gray-700 dark:text-gray-400">
                          <SketchCheck className="w-4 h-4" />
                          {hi ? 'आपके खाते में शामिल' : 'Included with your account'}
                        </div>
                      ) : (
                        <Link
                          to="/register"
                          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border-2 border-slate-900 font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white dark:border-white dark:text-white dark:hover:bg-white dark:hover:text-slate-900"
                        >
                          {hi ? 'मुफ़्त खाता बनाएं' : 'Create free account'}
                          <SketchArrowRight className="w-4 h-4" />
                        </Link>
                      )
                    ) : isCurrent ? (
                      <div className="space-y-2">
                        <div className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-sm font-semibold text-green-700 dark:text-green-300">
                          <SketchBadge className="w-4 h-4" />
                          {hi ? 'आपका वर्तमान प्लान' : 'Your current plan'}
                        </div>
                        <button
                          onClick={() => startCheckout(plan)}
                          disabled={busyPlan === plan.id}
                          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-50 dark:hover:bg-gray-700 transition disabled:opacity-60"
                        >
                          <SketchRefresh className="w-4 h-4" />
                          {hi ? 'इसी प्लान को आगे बढ़ाएँ' : 'Extend this plan'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startCheckout(plan)}
                        disabled={busyPlan === plan.id}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-slate-900 text-white font-semibold transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
                      >
                        {busyPlan === plan.id ? (
                          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <SketchCard className="w-4 h-4" />
                        )}
                        {busyPlan === plan.id
                          ? (hi ? 'रेज़रपे खुल रहा है…' : 'Opening Razorpay…')
                          : `${hi ? 'सब्सक्राइब करें' : 'Subscribe'} · ${formatINR(price)}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-6 text-xs text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
            <SketchLock className="w-4 h-4" />
            <span>
              {hi
                ? `भुगतान ${BUSINESS.paymentPartner} द्वारा संसाधित — हम आपका कार्ड विवरण नहीं देखते।`
                : `Payments processed by ${BUSINESS.paymentPartner} — we never see or store your card details.`}
            </span>
            <Link to="/refund-policy" className="text-emerald-600 dark:text-emerald-400 underline">
              {hi ? 'रिफंड और रद्दीकरण नीति पढ़ें' : 'Read the refund & cancellation policy'}
            </Link>
          </p>
        </section>

        {/* What you are buying */}
        <section className="border-y border-slate-200/80 bg-white/70 dark:border-gray-800 dark:bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {hi ? 'आप क्या खरीद रहे हैं' : 'What you are buying'}
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-3xl">
              {hi
                ? 'JhariaWatch एक सॉफ्टवेयर (SaaS) सदस्यता है — वेब डैशबोर्ड और Android ऐप तक पहुँच। यह भौतिक उत्पाद नहीं है: कुछ भी निर्मित, पैक या शिप नहीं होता।'
                : 'JhariaWatch is a software (SaaS) subscription — access to the web dashboard and the Android app. It is not a physical product: nothing is manufactured, packed or shipped.'}
            </p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {SITE_CLARITY.map((item) => (
                <div key={item.title.en} className="jw-note jw-note-hover p-5 flex gap-3">
                  <item.icon className="w-6 h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{pick(item.title)}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{pick(item.body)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-[14px] border border-dashed border-emerald-300 bg-emerald-50/70 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-100">
              <p>
                <strong>{hi ? 'डिलीवरी:' : 'Delivery:'}</strong>{' '}
                {hi
                  ? 'भुगतान सफल होते ही प्लान आपके खाते में सक्रिय हो जाता है। Android ऐप (JhariaWatch 1.2.0) उसी खाते से साइन इन करता है — अलग भुगतान की ज़रूरत नहीं।'
                  : 'The plan becomes active on your account as soon as the payment succeeds. The Android app (JhariaWatch 1.2.0) signs in with the same account — no separate purchase is needed.'}
              </p>
            </div>
          </div>
        </section>

        {/* Comparison table */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center gap-2">
            <SketchDocument className="w-5 h-5 text-emerald-600" />
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {hi ? 'प्लान तुलना' : 'Plan comparison'}
            </h2>
          </div>
          <div className="jw-note mt-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 dark:bg-white/5">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700 dark:text-gray-200">
                    {hi ? 'सुविधा' : 'Feature'}
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-200">{hi ? 'कम्युनिटी' : 'Community'}</th>
                  <th className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-300">{hi ? 'प्रो' : 'Pro'}</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-200">
                    {hi ? 'बिल्डर' : 'Builder'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-slate-200 dark:divide-gray-800">
                {COMPARISON.map((row) => (
                  <tr key={row.label.en}>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{pick(row.label)}</td>
                    {['free', 'pro', 'builder'].map((key) => (
                      <td key={key} className="px-4 py-3 text-center">
                        {row[key]
                          ? <SketchCheck className="w-4 h-4 text-green-600 mx-auto" />
                          : <SketchClose className="w-4 h-4 text-gray-300 dark:text-gray-600 mx-auto" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            {hi
              ? 'सभी प्लान में वेब डैशबोर्ड और Android ऐप शामिल है। सेंटिनल-1 डेटा की उपलब्धता ESA/सार्वजनिक स्रोतों पर निर्भर करती है।'
              : 'All plans include the web dashboard and the Android app. Sentinel-1 data availability depends on ESA / public sources.'}
          </p>
        </section>

        {/* Billing, payments & refunds */}
        <section className="border-y border-slate-200/80 bg-white/70 dark:border-gray-800 dark:bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {hi ? 'बिलिंग, भुगतान और रिफंड' : 'Billing, payments & refunds'}
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-3xl">
              {hi
                ? 'सब कुछ पारदर्शी है: कोई छिपा शुल्क नहीं, कोई ऑटो-डेबिट नहीं और रद्द करने पर कोई जुर्माना नहीं।'
                : 'Everything is transparent: no hidden charges, no auto-debit and no cancellation penalty.'}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="jw-note jw-note-hover p-4">
                <SketchCard className="w-5 h-5 text-emerald-600" />
                <h3 className="mt-2 font-semibold text-gray-900 dark:text-white text-sm">{hi ? 'भुगतान के तरीके' : 'Payment methods'}</h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {hi
                    ? 'UPI, डेबिट/क्रेडिट कार्ड, नेटबैंकिंग और वॉलेट — सब Razorpay के सुरक्षित पेज पर।'
                    : 'UPI, debit/credit cards, netbanking and wallets — all on Razorpay’s secure hosted page.'}
                </p>
              </div>
              <div className="jw-note jw-note-hover p-4">
                <SketchRefresh className="w-5 h-5 text-emerald-600" />
                <h3 className="mt-2 font-semibold text-gray-900 dark:text-white text-sm">{hi ? 'रिन्यूअल' : 'Renewal'}</h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {hi
                    ? 'कोई ऑटो-डेबिट नहीं। 30 या 365 दिन की पहुँच — आप जब चाहें रिन्यू करें।'
                    : 'No auto-debit and no saved mandate. 30 or 365 days of access — renew whenever you choose.'}
                </p>
              </div>
              <div className="jw-note jw-note-hover p-4">
                <SketchReceipt className="w-5 h-5 text-emerald-600" />
                <h3 className="mt-2 font-semibold text-gray-900 dark:text-white text-sm">{hi ? 'रिफंड' : 'Refunds'}</h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {hi
                    ? `भुगतान के ${BUSINESS.refundWindowDays} दिन के भीतर, सुविधाओं का उपयोग न होने पर पूरा रिफंड। `
                    : `Full refund within ${BUSINESS.refundWindowDays} days of payment when the paid features were not used. `}
                  <Link to="/refund-policy" className="text-emerald-600 dark:text-emerald-400 underline">
                    {hi ? 'नीति देखें' : 'Read policy'}
                  </Link>
                </p>
              </div>
              <div className="jw-note jw-note-hover p-4">
                <SketchPeople className="w-5 h-5 text-emerald-600" />
                <h3 className="mt-2 font-semibold text-gray-900 dark:text-white text-sm">{hi ? 'टीम और संस्थान' : 'Teams & institutions'}</h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {hi
                    ? 'परचेज़ ऑर्डर, 3 से अधिक सीट और GST इनवॉइस के लिए ईमेल करें।'
                    : 'Email us for purchase orders, more than 3 seats and GST invoices.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {hi ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently asked questions'}
          </h2>
          <div className="mt-6 space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.q.en}
                className="jw-note group p-4"
              >
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-gray-900 dark:text-white">
                  <span>{pick(faq.q)}</span>
                  <SketchChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{pick(faq.a)}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-gray-600 dark:text-gray-400">
            {hi ? 'और जानकारी:' : 'More details:'}{' '}
            <Link to="/terms-of-service" className="text-emerald-600 dark:text-emerald-400 underline">{hi ? 'सेवा की शर्तें' : 'Terms of Service'}</Link>{' · '}
            <Link to="/refund-policy" className="text-emerald-600 dark:text-emerald-400 underline">{hi ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}</Link>{' · '}
            <Link to="/privacy-policy" className="text-emerald-600 dark:text-emerald-400 underline">{hi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>
          </p>
        </section>

        {/* Support CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="relative isolate overflow-hidden rounded-[18px] bg-[#070b16] px-6 py-8 text-white ring-1 ring-white/10 sm:px-8">
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="jw-stamp text-emerald-300/90">
                  <SketchMail className="h-3.5 w-3.5" />
                  {hi ? 'सहायता' : 'Support'}
                </span>
                <h2 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
                  {hi ? 'कस्टम कोटेशन या कोई सवाल?' : 'Need a custom quote or have a question?'}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {hi
                    ? `${BUSINESS.supportEmail} पर लिखें — ${BUSINESS.responseTime} में उत्तर। सहायता समय: ${BUSINESS.supportHours}।`
                    : `Write to ${BUSINESS.supportEmail} — we reply within ${BUSINESS.responseTime}. Support hours: ${BUSINESS.supportHours}.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 sm:shrink-0">
                <a
                  href={supportMailto('JhariaWatch Pro subscription enquiry')}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-5 py-3 font-semibold text-slate-900 transition hover:bg-emerald-300"
                >
                  <SketchMail className="h-4 w-4" />
                  {hi ? 'ईमेल करें' : 'Email us'}
                </a>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 font-semibold text-white transition hover:border-white/50 hover:bg-white/10"
                >
                  {hi ? 'संपर्क पेज' : 'Contact page'}
                  <SketchArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Pricing;






