import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import LanguageToggle from './LanguageToggle';
import DarkModeToggle from './DarkModeToggle';
import { BUSINESS } from '../config/business';
import {
  SketchArrowRight,
  SketchClose,
  SketchMenu,
  SketchUser
} from './SketchIcons';

/**
 * Lightweight public header for the commercial pages (/pricing, /pro,
 * /refund-policy, /contact, /news). The landing page keeps its own richer
 * navbar. Styled like the landing header: paper bar, pencil underline links
 * and two clearly separated buttons (Login / Start free).
 */
const PublicHeader = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const hi = language === 'hi';

  const links = [
    { to: '/', label: hi ? 'होम' : 'Home' },
    { to: '/news', label: hi ? 'समाचार' : 'News' },
    { to: '/pricing', label: hi ? 'प्राइसिंग' : 'Pricing' },
    { to: '/refund-policy', label: hi ? 'रिफंड नीति' : 'Refund policy' },
    { to: '/contact', label: hi ? 'संपर्क' : 'Contact' }
  ];

  const navLinkClass = (to) =>
    `jw-pencil-underline text-sm font-medium transition ${
      pathname === to
        ? 'text-emerald-700 dark:text-emerald-400'
        : 'text-slate-600 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#fbfaf6]/92 backdrop-blur-xl dark:border-gray-800/80 dark:bg-gray-950/92">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3">
            <img
              src="/logo.png"
              alt={BUSINESS.brand}
              className="h-11 w-11 rounded-2xl ring-1 ring-slate-900/10 transition-transform duration-500 group-hover:-rotate-3 dark:ring-white/20"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              {BUSINESS.brand}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={navLinkClass(link.to)}
                aria-current={pathname === link.to ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>


          <div className="hidden items-center gap-2.5 lg:flex">
            <LanguageToggle
              glass={false}
              className="border border-slate-300 text-slate-600 hover:bg-white dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            />
            <DarkModeToggle className="border border-slate-300 bg-white/60 hover:bg-white dark:border-gray-700 dark:bg-transparent dark:hover:bg-gray-800" />
            <Link
              to={user ? '/dashboard' : '/login'}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/60 px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-[2px_2px_0_rgba(15,23,42,0.05)] transition hover:border-slate-400 hover:bg-white dark:border-gray-700 dark:bg-transparent dark:text-gray-200 dark:shadow-none dark:hover:border-gray-600 dark:hover:bg-gray-800"
            >
              <SketchUser className="h-4 w-4" />
              {user ? (hi ? 'डैशबोर्ड' : 'Dashboard') : (hi ? 'लॉगिन' : 'Login')}
            </Link>
            <Link
              to={user ? '/pro' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
            >
              {user ? (hi ? 'मेरा प्लान' : 'My plan') : (hi ? 'मुफ़्त शुरू करें' : 'Start free')}
              <SketchArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={hi ? 'मेन्यू' : 'Toggle menu'}
            aria-expanded={open}
            className="rounded-lg p-2 text-slate-700 transition hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
          >
            {open ? <SketchClose className="h-5 w-5" /> : <SketchMenu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="flex flex-col gap-1 border-t border-slate-200 pb-4 pt-3 dark:border-gray-800 lg:hidden">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-gray-800">
              <LanguageToggle
                glass={false}
                className="border border-slate-300 text-slate-600 dark:border-gray-700 dark:text-gray-300"
              />
              <DarkModeToggle className="border border-slate-300 bg-white/60 dark:border-gray-700 dark:bg-transparent" />
              <Link
                to={user ? '/dashboard' : '/login'}
                onClick={() => setOpen(false)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-gray-700 dark:text-gray-200"
              >
                <SketchUser className="h-4 w-4" />
                {user ? (hi ? 'डैशबोर्ड' : 'Dashboard') : (hi ? 'लॉगिन' : 'Login')}
              </Link>
              <Link
                to={user ? '/pro' : '/register'}
                onClick={() => setOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
              >
                {user ? (hi ? 'मेरा प्लान' : 'My plan') : (hi ? 'मुफ़्त' : 'Start free')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default PublicHeader;

