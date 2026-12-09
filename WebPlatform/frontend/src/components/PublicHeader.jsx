import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { BUSINESS } from '../config/business';
import { Menu, X } from 'lucide-react';

/**
 * Lightweight public header for the commercial pages (/pricing, /pro,
 * /refund-policy, /contact). The landing page keeps its own richer navbar.
 */
const PublicHeader = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const hi = language === 'hi';

  const links = [
    { to: '/', label: hi ? 'होम' : 'Home' },
    { to: '/pricing', label: hi ? 'प्राइसिंग' : 'Pricing' },
    { to: '/refund-policy', label: hi ? 'रिफंड नीति' : 'Refund policy' },
    { to: '/contact', label: hi ? 'संपर्क' : 'Contact' }
  ];

  return (
    <header className="sticky top-0 z-40 bg-sky-50/95 dark:bg-gray-800/95 backdrop-blur border-b border-sky-100 dark:border-gray-700">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt={BUSINESS.brand} className="w-11 h-11 rounded-xl" />
            <span className="text-xl font-bold text-sky-700 dark:text-sky-300">{BUSINESS.brand}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm font-medium text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to={user ? '/dashboard' : '/login'}
              className="text-sm font-medium text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition"
            >
              {user ? (hi ? 'डैशबोर्ड' : 'Dashboard') : (hi ? 'लॉगिन' : 'Login')}
            </Link>
            <Link
              to={user ? '/pro' : '/register'}
              className="bg-gradient-to-r from-sky-500 to-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:shadow-lg transition"
            >
              {user ? (hi ? 'मेरा प्लान' : 'My plan') : (hi ? 'मुफ़्त शुरू करें' : 'Start free')}
            </Link>
          </nav>

          <button
            onClick={() => setOpen((value) => !value)}
            className="md:hidden p-2 text-sky-700 dark:text-sky-300"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden pb-4 flex flex-col gap-3 border-t border-sky-200 dark:border-gray-700 pt-3">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="text-sm font-medium text-sky-700 dark:text-sky-300"
              >
                {link.label}
              </Link>
            ))}
            <Link to={user ? '/dashboard' : '/login'} onClick={() => setOpen(false)} className="text-sm font-medium text-sky-700 dark:text-sky-300">
              {user ? (hi ? 'डैशबोर्ड' : 'Dashboard') : (hi ? 'लॉगिन' : 'Login')}
            </Link>
            <Link
              to={user ? '/pro' : '/register'}
              onClick={() => setOpen(false)}
              className="bg-gradient-to-r from-sky-500 to-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold text-center"
            >
              {user ? (hi ? 'मेरा प्लान' : 'My plan') : (hi ? 'मुफ़्त शुरू करें' : 'Start free')}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default PublicHeader;
