import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, businessAddress, allEmails, allPhones, supportMailto, telHref } from '../config/business';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import { Mail, RefreshCw, ShieldCheck } from 'lucide-react';

const Section = ({ title, children }) => (
  <section className="border-t border-gray-100 dark:border-gray-700 pt-6 first:border-0 first:pt-0">
    <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-3">{title}</h2>
    <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">
      {children}
    </div>
  </section>
);

const RefundPolicy = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const windowDays = BUSINESS.refundWindowDays;

  useEffect(() => {
    const previous = document.title;
    document.title = hi
      ? 'रिफंड और रद्दीकरण नीति — JhariaWatch'
      : 'Refund & Cancellation Policy — JhariaWatch';
    return () => { document.title = previous; };
  }, [hi]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs uppercase tracking-wide text-sky-600 dark:text-sky-400 font-semibold">
            {BUSINESS.productType} &bull; {hi ? 'नीति' : 'Policy'}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">
            {hi ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {hi ? 'अंतिम अपडेट:' : 'Last updated:'} {BUSINESS.policyLastUpdated} &bull;{' '}
            {hi ? 'लागू:' : 'Applies to:'} {BUSINESS.website} {hi ? 'और' : 'and'} {BUSINESS.androidApp}
          </p>

          <div className="mt-6 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-gray-800 p-5 text-sm text-sky-900 dark:text-sky-100">
            <p className="flex items-start gap-2">
              <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>
                {hi
                  ? `सारांश: JhariaWatch एक सॉफ्टवेयर सदस्यता (SaaS) है — कोई भौतिक वस्तु नहीं बेची या भेजी जाती। भुगतान के ${windowDays} दिन के भीतर, सशुल्क सुविधाओं का उपयोग न होने पर पूरा रिफंड। कोई ऑटो-रिन्यूअल नहीं — आप कभी भी रद्द कर सकते हैं और भुगतान की गई अवधि तक पहुँच बनी रहती है।`
                  : `In short: JhariaWatch is a software subscription (SaaS) — no physical goods are sold or shipped. A full refund is available if you ask within ${windowDays} days of payment and the paid features have not been used. There is no auto-renewal: you can cancel anytime and keep access until the end of the period you paid for.`}
              </span>
            </p>
          </div>


          <div className="mt-8 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8 space-y-6">
            <Section title={hi ? '1. यह नीति किस पर लागू होती है' : '1. What this policy covers'}>
              <p>
                {hi
                  ? `यह नीति ${BUSINESS.legalName} ("हम") द्वारा ${BUSINESS.website} वेबसाइट और ${BUSINESS.androidApp} के माध्यम से बेची जाने वाली डिजिटल सदस्यताओं (Community, Pro और Builder & Institution) पर लागू होती है। सभी ऑनलाइन भुगतान ${BUSINESS.paymentPartner} के माध्यम से लिए जाते हैं।`
                  : `This policy covers the digital subscriptions (Community, Pro and Builder & Institution) sold by ${BUSINESS.legalName} ("we", "us") through the ${BUSINESS.website} website and the ${BUSINESS.androidApp} app. All online payments are collected through ${BUSINESS.paymentPartner}.`}
              </p>
              <p>
                {hi
                  ? 'JhariaWatch केवल सॉफ्टवेयर सेवा है: कोई वस्तु निर्मित, पैक, कूरियर या डिलीवर नहीं होती, इसलिए शिपिंग या डिलीवरी से जुड़े रिफंड लागू नहीं होते।'
                  : 'JhariaWatch is a software service only: nothing is manufactured, packed, couriered or delivered, so no shipping- or delivery-related refunds apply.'}
              </p>
            </Section>

            <Section title={hi ? '2. मुफ़्त प्लान' : '2. Free plan'}>
              <p>
                {hi
                  ? 'Community प्लान हमेशा मुफ़्त है और इसमें कोई भुगतान नहीं लिया जाता — इसलिए इस पर कोई रिफंड लागू नहीं होता। आप कभी भी मुफ़्त प्लान पर वापस आ सकते हैं।'
                  : 'The Community plan is free forever and involves no payment, so no refund applies to it. You can return to the free plan at any time.'}
              </p>
            </Section>

            <Section title={hi ? `3. ${windowDays}-दिन मनी-बैक गारंटी` : `3. ${windowDays}-day money-back guarantee`}>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {hi
                    ? `पहले भुगतान की तारीख से ${windowDays} दिन के भीतर अनुरोध करने पर पूरा रिफंड — बशर्ते आपने सशुल्क सुविधाओं (Pro चार्ट, डाइजेस्ट ईमेल, PDF/CSV रिपोर्ट) का उपयोग न किया हो।`
                    : `Full refund if you request it within ${windowDays} days of your first payment, provided the paid features (Pro charts, digest emails, PDF/CSV reports) were not used.`}
                </li>
                <li>
                  {hi
                    ? 'यदि सशुल्क सुविधाओं का उपयोग हो चुका है, तो हम शेष अवधि के अनुपात में (pro-rata) रिफंड दे सकते हैं — यह हमारे विवेक पर निर्भर है।'
                    : 'If the paid features have been used, we may offer a pro-rata refund for the unused part of the period, at our discretion.'}
                </li>
                <li>
                  {hi
                    ? 'स्वीकृत रिफंड 5–7 कार्यदिवसों में उसी भुगतान माध्यम (UPI/कार्ड/नेटबैंकिंग) पर वापस भेजे जाते हैं।'
                    : 'Approved refunds are sent back to the original payment method (UPI/card/netbanking) within 5–7 working days.'}
                </li>
              </ul>
            </Section>

            <Section title={hi ? '4. डुप्लिकेट, असफल या गलत भुगतान' : '4. Duplicate, failed or incorrect payments'}>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {hi
                    ? 'असफल भुगतान के लिए हम कभी शुल्क नहीं लेते। यदि राशि कट गई है, तो बैंक/Razorpay उसे 5–7 कार्यदिवसों में स्वतः वापस कर देते हैं।'
                    : 'We never charge for a failed payment. If an amount was blocked or debited, the bank/Razorpay reverses it automatically within 5–7 working days.'}
                </li>
                <li>
                  {hi
                    ? 'एक ही प्लान के लिए दो बार भुगतान हो जाने पर, अनुरोध मिलने पर अतिरिक्त राशि पूरी तरह वापस की जाती है।'
                    : 'If you are charged twice for the same plan, the extra amount is refunded in full once you tell us.'}
                </li>
                <li>
                  {hi
                    ? 'गलत प्लान खरीद लिया हो तो 7 दिन के भीतर बताएँ — हम प्लान बदल देंगे या अंतर वापस कर देंगे।'
                    : 'Bought the wrong plan? Tell us within 7 days and we will switch the plan or refund the difference.'}
                </li>
              </ul>
            </Section>

            <Section title={hi ? '5. रिफंड का अनुरोध कैसे करें' : '5. How to request a refund'}>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  {hi ? 'अपने पंजीकृत ईमेल से ' : 'Email us from your registered email address at '}
                  <a href={supportMailto('Refund request — JhariaWatch subscription')} className="text-sky-600 dark:text-sky-400 underline break-all">
                    {BUSINESS.supportEmail}
                  </a>
                  {hi ? ' पर लिखें (विषय: Refund request)।' : ' (subject: “Refund request”).'}
                </li>
                <li>
                  {hi
                    ? 'ईमेल में बताएँ: खाते का ईमेल, प्लान (Pro / Builder), भुगतान की तारीख, राशि और payment id (pay_ या plink_ से शुरू होने वाला संदर्भ, जो रसीद ईमेल में मिलता है)।'
                    : 'Include: your account email, the plan (Pro / Builder), payment date, amount and the payment id (a reference starting with pay_ or plink_ from your receipt email).'}
                </li>
                <li>
                  {hi
                    ? `हम ${BUSINESS.responseTime} के भीतर पुष्टि करते हैं और स्वीकृति के बाद 5–7 कार्यदिवसों में राशि वापस भेज देते हैं।`
                    : `We confirm within ${BUSINESS.responseTime}, and after approval the amount is returned within 5–7 working days.`}
                </li>
              </ol>
            </Section>

            <Section title={hi ? '6. किन स्थितियों में रिफंड नहीं मिलता' : '6. When a refund is not available'}>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {hi
                    ? `${windowDays} दिन की अवधि के बाद किया गया अनुरोध, या जब सशुल्क सुविधाओं का उपयोग हो चुका हो (तब केवल pro-rata, हमारे विवेक पर)।`
                    : `Requests made after the ${windowDays}-day window, or after the paid features have been used (only a pro-rata refund may then be offered, at our discretion).`}
                </li>
                <li>
                  {hi
                    ? 'सेवा की शर्तों का उल्लंघन, दुरुपयोग, डेटा स्क्रैपिंग या खाते के साझा किए जाने पर खाता निलंबित होने पर।'
                    : 'Accounts suspended for violating the Terms of Service, abuse, scraping or credential sharing.'}
                </li>
                <li>
                  {hi
                    ? 'तीसरे पक्ष के डेटा स्रोतों (ESA Sentinel-1, सरकारी पोर्टल) की अस्थायी अनुपलब्धता के कारण सेवा में रुकावट — हम इस दौरान सदस्यता को आगे बढ़ाने का प्रयास करते हैं।'
                    : 'Interruptions caused by temporary unavailability of third-party data sources (ESA Sentinel-1, government portals) — we try to extend the subscription instead.'}
                </li>
                <li>
                  {hi ? 'मुफ़्त Community प्लान (कोई भुगतान नहीं हुआ)।' : 'The free Community plan (no payment was made).'}
                </li>
              </ul>
            </Section>

            <Section title={hi ? '7. रद्दीकरण (कैंसिलेशन)' : '7. Cancellation'}>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {hi
                    ? 'कोई ऑटो-रिन्यूअल नहीं है — हम कोई मेंडेट सेव नहीं करते और आपके खाते से स्वतः भुगतान नहीं काटा जाता।'
                    : 'There is no auto-renewal — we do not store a mandate and never debit your account automatically.'}
                </li>
                <li>
                  {hi ? 'रद्द करने के तरीके: (a) ' : 'How to cancel: (a) '}
                  <Link to="/pro" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'प्राइसिंग पेज' : 'the pricing page'}</Link>
                  {hi ? ' पर “सदस्यता रद्द करें” बटन, या (b) ' : ' → “Cancel subscription”, or (b) '}
                  <a href={supportMailto('Cancel my JhariaWatch subscription')} className="text-sky-600 dark:text-sky-400 underline break-all">
                    {BUSINESS.supportEmail}
                  </a>
                  {hi ? ' पर ईमेल।' : ' by email.'}
                </li>
                <li>
                  {hi
                    ? 'रद्द करने पर भी भुगतान की गई अवधि के अंत तक सभी सशुल्क सुविधाएँ चालू रहती हैं; उसके बाद खाता Community प्लान पर आ जाता है। कोई रद्दीकरण शुल्क नहीं है।'
                    : 'After cancelling, all paid features stay active until the end of the period you already paid for; the account then returns to the Community plan. There is no cancellation fee.'}
                </li>
                <li>
                  {hi
                    ? 'रद्दीकरण से स्वतः रिफंड नहीं मिलता — रिफंड के लिए धारा 3 और 5 के अनुसार अनुरोध करें।'
                    : 'Cancellation alone does not trigger a refund — to get one, follow sections 3 and 5.'}
                </li>
              </ul>
            </Section>

            <Section title={hi ? '8. कीमतों और प्लान में बदलाव' : '8. Price and plan changes'}>
              <p>
                {hi
                  ? 'कीमतें बदल सकती हैं, लेकिन कोई भी बदलाव पहले से भुगतान की गई अवधि पर लागू नहीं होता। नई कीमत केवल अगली खरीद (रिन्यूअल) पर लागू होगी और वह खरीदने से पहले प्राइसिंग पेज पर स्पष्ट रूप से दिखाई देगी।'
                  : 'Prices may change, but no change is ever applied to a period you have already paid for. A new price only applies to your next purchase (renewal) and will be clearly displayed on the pricing page before you buy.'}
              </p>
              <p>
                {hi
                  ? 'ऊपर के प्लान में अपग्रेड करने के लिए नया भुगतान करें; नई अवधि उसी दिन से शुरू होती है। डाउनग्रेड के लिए रद्द करें और अवधि समाप्त होने पर नया प्लान खरीदें।'
                  : 'To upgrade, buy the higher plan — the new period starts on the payment date. To downgrade, cancel and buy the lower plan once the current period ends.'}
              </p>
            </Section>

            <Section title={hi ? '9. बैंक विवाद (चार्जबैक)' : '9. Chargebacks and payment disputes'}>
              <p>
                {hi
                  ? `यदि आपको लगता है कि गलत शुल्क लिया गया है, तो कृपया पहले ${BUSINESS.supportEmail} पर संपर्क करें। हम ${BUSINESS.responseTime} के भीतर जाँच कर उचित समाधान (रिफंड या प्लान सक्रिय करना) देते हैं। सीधे चार्जबैक दर्ज करने से समाधान में देरी हो सकती है।`
                  : `If you believe you were charged incorrectly, please contact ${BUSINESS.supportEmail} first. We investigate and resolve (refund or activation) within ${BUSINESS.responseTime}. Filing a chargeback immediately can delay the resolution.`}
              </p>
            </Section>

            <Section title={hi ? '10. संपर्क और शिकायत अधिकारी' : '10. Contact and grievance officer'}>
              <ul className="list-none space-y-1">
                <li><strong>{hi ? 'कंपनी:' : 'Company:'}</strong> {BUSINESS.legalName}</li>
                <li><strong>{hi ? 'उत्पाद:' : 'Product:'}</strong> {BUSINESS.brand} ({BUSINESS.productType})</li>
                <li>
                  <strong>{hi ? 'ईमेल:' : 'Email:'}</strong>{' '}
                  {allEmails().map((email, index) => (
                    <span key={email}>
                      {index > 0 && ' · '}
                      <a
                        href={index === 0 ? supportMailto('Refund / cancellation query') : `mailto:${email}`}
                        className="text-sky-600 dark:text-sky-400 underline break-all"
                      >
                        {email}
                      </a>
                    </span>
                  ))}
                </li>
                <li>
                  <strong>{hi ? 'फोन:' : 'Phone:'}</strong>{' '}
                  {allPhones().map((number, index) => (
                    <span key={number}>
                      {index > 0 && ' · '}
                      <a href={telHref(number)} className="text-sky-600 dark:text-sky-400 underline">
                        {number}
                      </a>
                    </span>
                  ))}
                </li>
                <li><strong>{hi ? 'पता:' : 'Address:'}</strong> {businessAddress()}</li>
                <li><strong>{hi ? 'सहायता समय:' : 'Support hours:'}</strong> {BUSINESS.supportHours}</li>
                <li><strong>{hi ? 'उत्तर समय:' : 'Response time:'}</strong> {BUSINESS.responseTime}</li>
              </ul>
              <p className="text-xs text-gray-500">
                {hi
                  ? 'यह नीति भारतीय उपभोक्ता संरक्षण अधिनियम, 2019 और लागू ई-कॉमर्स नियमों के अनुरूप बनाई गई है।'
                  : 'This policy is written to align with the Indian Consumer Protection Act, 2019 and applicable e-commerce rules.'}
              </p>
            </Section>
          </div>

          <div className="mt-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-sky-600" />
              हिंदी सारांश
            </h2>
            <ul className="mt-3 list-disc pl-5 space-y-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <li>JhariaWatch एक सॉफ्टवेयर सदस्यता है — कोई भौतिक सामान नहीं बेचा या भेजा जाता।</li>
              <li>भुगतान के {windowDays} दिन के भीतर, सशुल्क सुविधाओं का उपयोग न होने पर पूरा रिफंड।</li>
              <li>रिफंड के लिए {BUSINESS.supportEmail} पर payment id के साथ लिखें; स्वीकृति के बाद 5–7 कार्यदिवसों में राशि वापस।</li>
              <li>कोई ऑटो-डेबिट नहीं — रिन्यूअल आपकी सहमति से।</li>
              <li>रद्द करने पर भुगतान की गई अवधि तक सुविधाएँ चालू रहती हैं; कोई रद्दीकरण शुल्क नहीं।</li>
            </ul>
          </div>

          <p className="mt-8 text-sm text-gray-600 dark:text-gray-400">
            {hi ? 'यह भी देखें:' : 'See also:'}{' '}
            <Link to="/terms-of-service" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'सेवा की शर्तें' : 'Terms of Service'}</Link>{' · '}
            <Link to="/privacy-policy" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>{' · '}
            <Link to="/pricing" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'प्राइसिंग' : 'Pricing'}</Link>{' · '}
            <Link to="/contact" className="text-sky-600 dark:text-sky-400 underline">{hi ? 'संपर्क करें' : 'Contact us'}</Link>
          </p>

          <a
            href={supportMailto('Refund / cancellation query')}
            className="mt-6 inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold px-5 py-3 rounded-lg hover:shadow-lg transition"
          >
            <Mail className="w-4 h-4" />
            {hi ? 'रिफंड के लिए ईमेल करें' : 'Email us about a refund'}
          </a>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default RefundPolicy;

