import React from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS, allPhones, supportMailto, telHref } from '../config/business';
import LanguageToggle from './LanguageToggle';
import SupportWidget from './SupportWidget';
import {
  Bell,
  Camera,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Phone,
  Satellite,
  Shield,
  Siren,
  User
} from 'lucide-react';

const linkClasses = ({ isActive }) =>
  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-primary text-white shadow-sm dark:bg-sky-600'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-gray-800 dark:hover:text-white'
  }`;

const Layout = () => {
  const { t } = useTranslation();
  const { logout, user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const hi = language === 'hi';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = (user?.name || user?.email || 'J')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const sections = [
    {
      label: hi ? 'निगरानी' : 'Monitor',
      items: [
        { to: '/dashboard', icon: LayoutDashboard, label: t('nav.home'), end: true },
        { to: '/dashboard/risk-check', icon: MapPin, label: t('nav.riskCheck') },
        { to: '/dashboard/satellite', icon: Satellite, label: hi ? 'सैटेलाइट डेटा' : 'Satellite data' }
      ]
    },
    {
      label: hi ? 'कार्रवाई' : 'Act',
      items: [
        { to: '/dashboard/report', icon: Camera, label: t('nav.report') },
        { to: '/dashboard/alerts', icon: Bell, label: t('nav.alerts') },
        { to: '/dashboard/safety', icon: Shield, label: t('nav.safety') },
        { to: '/dashboard/emergency', icon: Siren, label: t('nav.emergency') }
      ]
    },
    {
      label: hi ? 'खाता' : 'Account',
      items: [
        { to: '/dashboard/profile', icon: User, label: t('nav.profile') },
        { to: '/pro', icon: CreditCard, label: hi ? 'मेरा प्लान' : 'My plan' }
      ]
    }
  ];

  const mobileTabs = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.home'), end: true },
    { to: '/dashboard/risk-check', icon: MapPin, label: t('nav.riskCheck') },
    { to: '/dashboard/report', icon: Camera, label: t('nav.report') },
    { to: '/dashboard/alerts', icon: Bell, label: t('nav.alerts') },
    { to: '/dashboard/profile', icon: User, label: t('nav.profile') }
  ];

  const primaryPhone = allPhones()[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950">

      {/* ── Desktop sidebar ─────────────────────────────────────────────── */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-slate-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <Link
          to="/dashboard"
          className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5 dark:border-gray-800"
        >
          <img src="/logo.png" alt={BUSINESS.brand} className="h-9 w-9 rounded-lg" />
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold text-slate-900 dark:text-white">{BUSINESS.brand}</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
              {hi ? 'धंसाव निगरानी' : 'Subsidence monitoring'}
            </span>
          </span>
        </Link>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.label}>
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                {section.label}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} className={linkClasses}>
                    <item.icon className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-slate-100 p-3 dark:border-gray-800">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium text-slate-400">
              {hi ? 'भाषा' : 'Language'}
            </span>
            <LanguageToggle
              glass={false}
              className="bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-gray-800 dark:text-slate-300"
            />
          </div>
          <Link
            to="/pro"
            className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 px-3 py-2.5 text-xs font-semibold text-sky-700 transition hover:from-sky-100 hover:to-blue-100 dark:from-sky-900/30 dark:to-blue-900/20 dark:text-sky-300"
          >
            <span className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              {hi ? 'प्लान और बिलिंग' : 'Plan & billing'}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>

          <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-gray-800">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              <LifeBuoy className="h-3 w-3" />
              {hi ? 'सहायता' : 'Support'}
            </p>
            <a
              href={telHref(primaryPhone)}
              className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-sky-600 dark:text-slate-200 dark:hover:text-sky-400"
            >
              <Phone className="h-3 w-3" />
              {primaryPhone}
            </a>
            <a
              href={supportMailto('JhariaWatch support')}
              className="mt-1 block truncate text-[11px] text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400"
            >
              {BUSINESS.supportEmail}
            </a>
          </div>

          <div className="flex items-center gap-2 rounded-xl px-1 py-1">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-sky-600">
              {initials || 'JW'}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {user?.name || (hi ? 'उपयोगकर्ता' : 'User')}
              </span>
              <span className="block truncate text-[11px] text-slate-400">{user?.email}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title={hi ? 'लॉगआउट' : 'Logout'}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>


      {/* ── Mobile top bar ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2">
          <img src="/logo.png" alt={BUSINESS.brand} className="h-8 w-8 rounded-lg" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">{BUSINESS.brand}</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <LanguageToggle
            glass={false}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-gray-800 dark:text-slate-300"
          />
          <button
            type="button"
            onClick={handleLogout}
            aria-label={hi ? 'लॉगआउट' : 'Logout'}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ── Page content ────────────────────────────────────────────────── */}
      <main className="pb-24 lg:pb-0 lg:pl-64">
        <Outlet />
      </main>

      {/* ── Mobile bottom tabs ──────────────────────────────────────────── */}
      <nav className="safe-area-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 lg:hidden">
        <div className="mx-auto flex h-16 max-w-lg items-stretch justify-around">
          {mobileTabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? 'text-primary dark:text-sky-400'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute top-0 h-0.5 w-8 rounded-full transition-opacity ${
                      isActive ? 'bg-primary opacity-100 dark:bg-sky-400' : 'opacity-0'
                    }`}
                  />
                  <tab.icon className="h-5 w-5" />
                  <span className="text-[10px] font-semibold">{tab.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <SupportWidget />
    </div>
  );
};

export default Layout;
