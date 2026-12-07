import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, businessAddress, allEmails, allPhones, supportMailto, telHref, websiteHost } from '../config/business';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import { Clock, Mail, MapPin, MessageSquare, Phone, Receipt, ShieldCheck } from 'lucide-react';

const Contact = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const address = businessAddress();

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
      icon: Mail,
      title: hi ? 'सामान्य सहायता' : 'General support',
      body: hi
        ? 'ऐप, डेटा, रिपोर्ट और खाते से जुड़े सवाल। हम कार्यदिवसों में उत्तर देते हैं।'
        : 'Questions about the app, data, reports or your account. We reply on business days.',
      actions: allEmails().map((email) => mailLink(email, 'JhariaWatch support'))
    },
    {
      icon: Receipt,
      title: hi ? 'बिलिंग और रिफंड' : 'Billing & refunds',
      body: hi
        ? 'रसीद, GST इनवॉइस, डुप्लिकेट भुगतान या रिफंड के लिए लिखें — payment id साथ भेजें।'
        : 'Receipts, GST invoices, duplicate payments or refunds — please include your payment id.',
      actions: allEmails().map((email) =>
        mailLink(email, 'Billing / refund query — JhariaWatch')
      )
    },
    {
      icon: ShieldCheck,
      title: hi ? 'गोपनीयता और डेटा' : 'Privacy & data requests',
      body: hi
        ? 'अपना डेटा देखने, सुधारने या हटाने के अनुरोध के लिए।'
        : 'Requests to access, correct or delete your personal data.',
      actions: [mailLink(BUSINESS.privacyEmail, 'Privacy / data request — JhariaWatch')]
    },
    {
      icon: Phone,
      title: hi ? 'फोन सहायता' : 'Phone support',
      body: hi
        ? 'सोम–शनि, 10:00–18:00 IST के बीच कॉल करें।'
        : 'Call us Monday–Saturday, 10:00–18:00 IST.',
      actions: allPhones().map((number) => ({ label: number, href: telHref(number) }))
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        <section className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <p className="text-xs uppercase tracking-wide text-sky-600 dark:text-sky-400 font-semibold">
              {hi ? 'संपर्क करें' : 'Contact us'}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">
              {hi ? 'हम आपकी मदद के लिए हैं' : 'We are here to help'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-gray-600 dark:text-gray-400 max-w-2xl">
              {hi
                ? `JhariaWatch, ${BUSINESS.legalName} का ${BUSINESS.productType} उत्पाद है। सहायता, बिलिंग, रिफंड या कस्टम प्लान के लिए नीचे दिए किसी भी माध्यम से संपर्क करें। उत्तर समय: ${BUSINESS.responseTime}।`
                : `JhariaWatch is a ${BUSINESS.productType} product of ${BUSINESS.legalName}. Reach us for support, billing, refunds or custom plans. Typical response time: ${BUSINESS.responseTime}.`}
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {cards.map((card) => (
                <div key={card.title} className="rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                  <card.icon className="w-5 h-5 text-sky-600" />
                  <h2 className="mt-2 font-semibold text-gray-900 dark:text-white">{card.title}</h2>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{card.body}</p>
                  <div className="mt-3 space-y-1">
                    {card.actions.map((action) => (
                      <a
                        key={action.label}
                        href={action.href}
                        className="block text-sm font-semibold text-sky-600 dark:text-sky-400 underline break-all"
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

        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-sky-600" />
                {hi ? 'पंजीकृत कार्यालय' : 'Registered office'}
              </h2>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {BUSINESS.legalName}<br />
                {address}
              </p>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 flex-shrink-0 text-sky-600" />
                <span>{BUSINESS.supportHours}</span>
              </p>
              <p className="mt-4 text-xs text-gray-500">
                {hi
                  ? 'यह एक सॉफ्टवेयर (SaaS) व्यवसाय है — कार्यालय पर कोई खुदरा काउंटर या उत्पाद डिलीवरी नहीं है।'
                  : 'This is a software (SaaS) business — there is no retail counter or product delivery at the office.'}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-sky-600" />
                {hi ? 'व्यवसाय का विवरण' : 'Business details'}
              </h2>
              <dl className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex justify-between gap-3">
                  <dt>{hi ? 'कंपनी' : 'Legal entity'}</dt>
                  <dd className="font-medium text-gray-800 dark:text-gray-200 text-right">{BUSINESS.legalName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{hi ? 'उत्पाद' : 'Product'}</dt>
                  <dd className="font-medium text-gray-800 dark:text-gray-200 text-right">{BUSINESS.brand}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{hi ? 'प्रकार' : 'Business model'}</dt>
                  <dd className="font-medium text-gray-800 dark:text-gray-200 text-right">{BUSINESS.productType}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{hi ? 'वेबसाइट' : 'Website'}</dt>
                  <dd className="font-medium text-gray-800 dark:text-gray-200 text-right break-all">{websiteHost()}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{hi ? 'भुगतान पार्टनर' : 'Payment partner'}</dt>
                  <dd className="font-medium text-gray-800 dark:text-gray-200 text-right">{BUSINESS.paymentPartner}</dd>
                </div>
                {BUSINESS.gstin && (
                  <div className="flex justify-between gap-3">
                    <dt>GSTIN</dt>
                    <dd className="font-medium text-gray-800 dark:text-gray-200 text-right">{BUSINESS.gstin}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 dark:bg-gray-800 dark:border-amber-900 p-5 text-sm text-amber-900 dark:text-amber-200">
            <p>
              <strong>{hi ? 'भुगतान से जुड़ी शिकायत?' : 'Payment issue?'}</strong>{' '}
              {hi
                ? `अपनी रसीद से payment id (pay_ / plink_ / order_ संदर्भ), भुगतान की तारीख, राशि और पंजीकृत ईमेल भेजें — हम ${BUSINESS.paymentPartner} के साथ जाँच कर ${BUSINESS.responseTime} में उत्तर देंगे।`
                : `Send the payment id from your receipt (a reference starting with pay_ / plink_ / order_), the date, the amount and your registered email — we check it with ${BUSINESS.paymentPartner} and reply within ${BUSINESS.responseTime}.`}
            </p>
          </div>

          <p className="mt-8 text-sm text-gray-600 dark:text-gray-400">
            {hi ? 'उपयोगी लिंक:' : 'Useful links:'}{' '}
            <Link to="/pricing" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'प्राइसिंग' : 'Pricing'}</Link>{' · '}
            <Link to="/refund-policy" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}</Link>{' · '}
            <Link to="/terms-of-service" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'सेवा की शर्तें' : 'Terms of Service'}</Link>{' · '}
            <Link to="/privacy-policy" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Contact;
