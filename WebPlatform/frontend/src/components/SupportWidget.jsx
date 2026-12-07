import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, allEmails, allPhones, supportMailto, telHref } from '../config/business';
import { Clock, Headphones, Mail, MessageCircle, Phone, ShieldAlert, X } from 'lucide-react';

/**
 * Floating support widget (bottom-left on the signed-in app shell).
 *
 * Replaces the old bare phone glyph: it opens a small panel with both support
 * numbers, both email addresses and the support hours, so a user in the field
 * never has to hunt for a contact. Numbers/emails come from config/business.js
 * so every surface of the product stays in sync.
 */
const SupportWidget = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  const phones = allPhones();
  const emails = allEmails();

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const onPointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="fixed left-4 bottom-20 z-40 print:hidden lg:left-72 lg:bottom-6"
    >
      {open && (
        <div
          role="dialog"
          aria-label={hi ? 'सहायता से संपर्क करें' : 'Contact support'}
          className="mb-3 w-[19rem] sm:w-80 overflow-hidden rounded-2xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl shadow-slate-900/20"
        >
          <div className="flex items-start justify-between gap-3 bg-primary dark:bg-gray-800 px-4 py-3.5 text-white">
            <div>
              <p className="text-sm font-semibold leading-tight">
                {hi ? 'JhariaWatch सहायता' : 'JhariaWatch support'}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-blue-100/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {hi ? 'सोम–शनि · 10:00–18:00 IST' : 'Mon–Sat · 10:00–18:00 IST'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={hi ? 'बंद करें' : 'Close'}
              className="rounded-lg p-1 text-blue-100/80 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 px-4 py-4">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                {hi ? 'कॉल करें' : 'Call us'}
              </p>
              <ul className="space-y-1.5">
                {phones.map((number) => (
                  <li key={number}>
                    <a
                      href={telHref(number)}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-gray-800"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <Phone className="h-3.5 w-3.5" />
                      </span>
                      <span className="tabular-nums">{number}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                {hi ? 'ईमेल करें' : 'Email us'}
              </p>
              <ul className="space-y-1.5">
                {emails.map((email, index) => (
                  <li key={email}>
                    <a
                      href={index === 0 ? supportMailto('JhariaWatch support') : `mailto:${email}`}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-gray-800"
                    >
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400">
                        <Mail className="h-3.5 w-3.5" />
                      </span>
                      <span className="break-all text-[13px]">{email}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500 dark:bg-gray-800 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 flex-shrink-0" />
              {hi
                ? `${BUSINESS.supportHours} · उत्तर ${BUSINESS.responseTime}`
                : `${BUSINESS.supportHours} · replies in ${BUSINESS.responseTime}`}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-gray-800 pt-3">
              <Link
                to="/contact"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {hi ? 'संपर्क पेज' : 'Contact page'}
              </Link>
              <Link
                to="/dashboard/emergency"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {hi ? 'आपातकालीन' : 'Emergency'}
              </Link>
            </div>
          </div>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={hi ? 'सहायता से संपर्क करें' : 'Contact support'}
        className="group flex items-center gap-2 rounded-full bg-primary dark:bg-sky-600 px-3.5 py-3 text-white shadow-lg shadow-slate-900/25 transition hover:bg-primary-light dark:hover:bg-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
      >
        <Headphones className="h-5 w-5" />
        <span className="hidden text-xs font-semibold uppercase tracking-wide sm:inline">
          {hi ? 'सहायता' : 'Support'}
        </span>
      </button>
    </div>
  );
};

export default SupportWidget;
