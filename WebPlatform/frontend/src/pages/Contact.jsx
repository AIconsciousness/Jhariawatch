import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, businessAddress, allEmails, allPhones, supportMailto, telHref, websiteHost } from '../config/business';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import HeroAtmosphere from '../components/HeroAtmosphere';
import {
  SketchChat,
  SketchClock,
  SketchDocument,
  SketchHazard,
  SketchMail,
  SketchOffice,
  SketchPhone,
  SketchReceipt,
  SketchShield
} from '../components/SketchIcons';

const Contact = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const address = businessAddress();
  const primaryEmail = allEmails()[0];
  const primaryPhone = allPhones()[0];

  useEffect(() => {
    const previous = document.title;
    document.title = hi ? 'संपर्क करें — JhariaWatch' : 'Contact us — JhariaWatch';
    return () => { document.title = previous; };
  }, [hi]);

  const mailLink = (email, subject) => ({
    label: email,
    href: email === BUSINESS.supportEmail ? supportMailto(subject) : `mailto:${email}`
  });

  const cards = [
    {
      icon: SketchMail,
      title: hi ? 'सामान्य सहायता' : 'General support',
      body: hi
        ? 'ऐप, डेटा, रिपोर्ट और खाते से जुड़े सवाल। हम कार्यदिवसों में उत्तर देते हैं।'
        : 'Questions about the app, data, reports or your account. We reply on business days.',
      actions: allEmails().map((email) => mailLink(email, 'JhariaWatch support'))
    },
    {
      icon: SketchReceipt,
      title: hi ? 'बिलिंग और रिफंड' : 'Billing & refunds',
      body: hi
        ? 'रसीद, GST इनवॉइस, डुप्लिकेट भुगतान या रिफंड के लिए लिखें — payment id साथ भेजें।'
        : 'Receipts, GST invoices, duplicate payments or refunds — please include your payment id.',
      actions: allEmails().map((email) =>
        mailLink(email, 'Billing / refund query — JhariaWatch')
      )
    },
    {
      icon: SketchShield,
      title: hi ? 'गोपनीयता और डेटा' : 'Privacy & data requests',
      body: hi
        ? 'अपना डेटा देखने, सुधारने या हटाने के अनुरोध के लिए।'
        : 'Requests to access, correct or delete your personal data.',
      actions: [mailLink(BUSINESS.privacyEmail, 'Privacy / data request — JhariaWatch')]
    },
    {
      icon: SketchPhone,
      title: hi ? 'फोन सहायता' : 'Phone support',
      body: hi
        ? 'सोम–शनि, 10:00–18:00 IST के बीच कॉल करें।'
        : 'Call us Monday–Saturday, 10:00–18:00 IST.',
      actions: allPhones().map((number) => ({ label: number, href: telHref(number) }))
    }
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#fbfaf6] dark:bg-gray-950">
      <PublicHeader />

      <main className="flex-1">
        {/* hero — same dark notebook as the landing page */}
        <section className="relative isolate overflow-hidden bg-[#070b16] px-4 py-14 text-white sm:px-6 sm:py-16 lg:px-8">
          <HeroAtmosphere />
          <div className="relative mx-auto max-w-4xl">
            <span className="jw-stamp text-emerald-300/90">
              <SketchChat className="h-3.5 w-3.5" />
              {hi ? 'संपर्क करें' : 'Contact us'}
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              {hi ? 'हम आपकी मदद के लिए हैं' : 'We are here to help'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {hi
                ? `JhariaWatch, ${BUSINESS.legalName} का ${BUSINESS.productType} उत्पाद है। सहायता, बिलिंग, रिफंड या कस्टम प्लान के लिए नीचे दिए किसी भी माध्यम से संपर्क करें। उत्तर समय: ${BUSINESS.responseTime}।`
                : `JhariaWatch is a ${BUSINESS.productType} product of ${BUSINESS.legalName}. Reach us for support, billing, refunds or custom plans. Typical response time: ${BUSINESS.responseTime}.`}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={supportMailto('JhariaWatch support')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-px hover:bg-emerald-50"
              >
                <SketchMail className="h-4 w-4" />
                {primaryEmail || (hi ? 'ईमेल भेजें' : 'Email us')}
              </a>
              {primaryPhone && (
                <a
                  href={telHref(primaryPhone)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-px hover:border-white/45 hover:bg-white/10"
                >
                  <SketchPhone className="h-4 w-4" />
                  {primaryPhone}
                </a>
              )}
            </div>
          </div>
        </section>

        {/* support channels */}
        <section className="jw-paper-grid border-b border-slate-200/70 dark:border-gray-800">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {hi ? 'किस चीज़ में मदद चाहिए?' : 'What do you need help with?'}
              </h2>
              <span className="jw-stamp hidden text-slate-400 dark:text-gray-500 sm:inline-flex">
                {hi ? '4 माध्यम' : '4 channels'}
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {cards.map((card) => (
                <div key={card.title} className="jw-note jw-note-hover p-5">
                  <card.icon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
                    {card.body}
                  </p>
                  <div className="mt-3 space-y-1">
                    {card.actions.map((action) => (
                      <a
                        key={action.label}
                        href={action.href}
                        className="block break-all text-sm font-semibold text-emerald-700 underline decoration-emerald-300 decoration-dotted underline-offset-2 transition hover:text-emerald-800 dark:text-emerald-400 dark:decoration-emerald-700"
                      >
                        {action.label}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* office + business details */}
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="jw-note p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <SketchOffice className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                {hi ? 'पंजीकृत कार्यालय' : 'Registered office'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
                {BUSINESS.legalName}<br />
                {address}
              </p>
              <p className="mt-3 flex items-start gap-2 text-sm text-slate-600 dark:text-gray-400">
                <SketchClock className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{BUSINESS.supportHours}</span>
              </p>
              <p className="mt-4 border-t border-dashed border-slate-200 pt-3 text-xs leading-relaxed text-slate-500 dark:border-gray-800 dark:text-gray-500">
                {hi
                  ? 'यह एक सॉफ्टवेयर (SaaS) व्यवसाय है — कार्यालय पर कोई खुदरा काउंटर या उत्पाद डिलीवरी नहीं है।'
                  : 'This is a software (SaaS) business — there is no retail counter or product delivery at the office.'}
              </p>
            </div>

            <div className="jw-note p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <SketchDocument className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                {hi ? 'व्यवसाय का विवरण' : 'Business details'}
              </h2>
              <dl className="mt-3 divide-y divide-dashed divide-slate-200 text-sm dark:divide-gray-800">
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-slate-500 dark:text-gray-400">{hi ? 'कंपनी' : 'Legal entity'}</dt>
                  <dd className="text-right font-medium text-slate-800 dark:text-gray-200">{BUSINESS.legalName}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-slate-500 dark:text-gray-400">{hi ? 'उत्पाद' : 'Product'}</dt>
                  <dd className="text-right font-medium text-slate-800 dark:text-gray-200">{BUSINESS.brand}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-slate-500 dark:text-gray-400">{hi ? 'प्रकार' : 'Business model'}</dt>
                  <dd className="text-right font-medium text-slate-800 dark:text-gray-200">{BUSINESS.productType}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-slate-500 dark:text-gray-400">{hi ? 'वेबसाइट' : 'Website'}</dt>
                  <dd className="break-all text-right font-medium text-slate-800 dark:text-gray-200">{websiteHost()}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-slate-500 dark:text-gray-400">{hi ? 'भुगतान पार्टनर' : 'Payment partner'}</dt>
                  <dd className="text-right font-medium text-slate-800 dark:text-gray-200">{BUSINESS.paymentPartner}</dd>
                </div>
                {BUSINESS.gstin && (
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-500 dark:text-gray-400">GSTIN</dt>
                    <dd className="text-right font-medium text-slate-800 dark:text-gray-200">{BUSINESS.gstin}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>


          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
            <SketchHazard className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" />
            <p className="leading-relaxed">
              <strong>{hi ? 'भुगतान से जुड़ी शिकायत?' : 'Payment issue?'}</strong>{' '}
              {hi
                ? `अपनी रसीद से payment id (pay_ / plink_ / order_ संदर्भ), भुगतान की तारीख, राशि और पंजीकृत ईमेल भेजें — हम ${BUSINESS.paymentPartner} के साथ जाँच कर ${BUSINESS.responseTime} में उत्तर देंगे।`
                : `Send the payment id from your receipt (a reference starting with pay_ / plink_ / order_), the date, the amount and your registered email — we check it with ${BUSINESS.paymentPartner} and reply within ${BUSINESS.responseTime}.`}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-gray-400">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-gray-500">
              {hi ? 'उपयोगी लिंक' : 'Useful links'}
            </span>
            <Link to="/pricing" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
              {hi ? 'प्राइसिंग' : 'Pricing'}
            </Link>
            <Link to="/refund-policy" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
              {hi ? 'रिफंड और रद्दीकरण नीति' : 'Refund & cancellation policy'}
            </Link>
            <Link to="/terms-of-service" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
              {hi ? 'सेवा की शर्तें' : 'Terms of Service'}
            </Link>
            <Link to="/privacy-policy" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
              {hi ? 'गोपनीयता नीति' : 'Privacy Policy'}
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Contact;

