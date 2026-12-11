import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, businessAddress, allEmails, allPhones, supportMailto, telHref } from '../config/business';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

/**
 * Public site footer used by /pricing, /pro, /refund-policy and /contact.
 * Carries the merchant identity + policy links that payment gateway
 * reviewers look for.
 */
const SiteFooter = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const address = businessAddress();

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:gap-10 md:grid-cols-5">
          <div className="col-span-2 md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <img src="/logo.png" alt={BUSINESS.brand} className="w-10 h-10 rounded-lg" />
              <span className="text-xl font-bold">{BUSINESS.brand}</span>
            </div>
            <p className="text-sm text-gray-400 max-w-sm">{BUSINESS.productSummary}</p>
            <p className="mt-4 text-xs uppercase tracking-wide text-gray-500">
              {BUSINESS.productType} &bull; {BUSINESS.legalName}
            </p>
          </div>

          {/* On phones the link groups sit two-up. Products takes the full row
              (its links split into two columns) so that Legal and Contact share
              the last row — same rhythm as the landing footer. */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-bold mb-4">{hi ? 'उत्पाद' : 'Product'}</h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-400 md:block md:space-y-2">
              <li><Link to="/" className="hover:text-white transition">{hi ? 'होम' : 'Home'}</Link></li>
              <li><Link to="/pricing" className="hover:text-white transition">{hi ? 'प्राइसिंग / प्लान' : 'Pricing & plans'}</Link></li>
              <li><Link to="/register" className="hover:text-white transition">{hi ? 'मुफ़्त खाता बनाएं' : 'Create free account'}</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition">{hi ? 'डैशबोर्ड' : 'Dashboard'}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4">{hi ? 'कानूनी' : 'Legal'}</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/terms-of-service" className="hover:text-white transition">{hi ? 'सेवा की शर्तें' : 'Terms of Service'}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white transition">{hi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link></li>
              <li>
                <Link to="/refund-policy" className="hover:text-white transition">
                  {hi ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}
                </Link>
              </li>
              <li><Link to="/cookie-policy" className="hover:text-white transition">{hi ? 'कुकी नीति' : 'Cookie Policy'}</Link></li>
            </ul>
          </div>

          <div className="min-w-0">
            <h4 className="font-bold mb-4">{hi ? 'संपर्क' : 'Contact'}</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              {allEmails().map((email, index) => (
                <li key={email} className="flex items-start gap-2">
                  <Mail className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <a
                    href={index === 0 ? supportMailto('JhariaWatch support') : `mailto:${email}`}
                    className="min-w-0 break-all transition hover:text-white"
                  >
                    {email}
                  </a>
                </li>
              ))}
              {allPhones().map((number) => (
                <li key={number} className="flex items-start gap-2">
                  <Phone className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <a href={telHref(number)} className="hover:text-white transition">
                    {number}
                  </a>
                </li>
              ))}
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{address}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{BUSINESS.supportHours}</span>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition">
                  {hi ? 'संपर्क पेज' : 'Contact page'}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-gray-800 pt-6 space-y-2 text-xs text-gray-400">
          <p className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-green-400 flex-shrink-0" />
            {hi
              ? `भुगतान ${BUSINESS.paymentPartner} के सुरक्षित चेकआउट से होते हैं (UPI, कार्ड, नेटबैंकिंग)। हम आपके कार्ड का विवरण कभी सेव नहीं करते।`
              : `Payments are processed by ${BUSINESS.paymentPartner} (UPI, cards, netbanking, wallets). We never see or store your card details.`}
          </p>
          {BUSINESS.gstin && <p>GSTIN: {BUSINESS.gstin}</p>}
          <p>
            &copy; {new Date().getFullYear()} {BUSINESS.legalName}. {hi ? 'सर्वाधिकार सुरक्षित।' : 'All rights reserved.'}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
