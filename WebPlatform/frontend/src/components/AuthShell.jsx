import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS } from '../config/business';
import HeroAtmosphere from './HeroAtmosphere';
import DarkModeToggle from './DarkModeToggle';
import LanguageToggle from './LanguageToggle';
import {
  SketchArrowLeft,
  SketchLanguage,
  SketchSatellite,
  SketchShield
} from './SketchIcons';

const POINTS = [
  {
    icon: SketchSatellite,
    en: 'Sentinel-1 passes over Jharia every 6–12 days',
    hi: 'सेंटिनल-1 हर 6–12 दिन में झरिया के ऊपर से गुज़रता है'
  },
  {
    icon: SketchShield,
    en: 'Zone-level risk, alerts and damage reports in one account',
    hi: 'ज़ोन-स्तर का जोखिम, अलर्ट और नुकसान रिपोर्ट — एक ही खाते में'
  },
  {
    icon: SketchLanguage,
    en: 'Everything readable in Hindi and English',
    hi: 'हर जानकारी हिंदी और अंग्रेज़ी में'
  }
];

/**
 * Shared shell for /login and /register.
 *
 * Left: the dark field-notebook panel (logo, promise, three pencil bullets)
 * built on the same atmosphere layer as the landing hero.
 * Right: a paper card holding whichever form the page passes in.
 *
 * The panel is hidden below `lg` so the form stays the first thing on a phone;
 * the form column keeps its own compact brand row there.
 */
const AuthShell = ({ children }) => {
  const { language } = useLanguage();
  const hi = language === 'hi';

  return (
    <div className="min-h-screen bg-[#f7f6f1] dark:bg-gray-950 lg:grid lg:grid-cols-[1.02fr_minmax(0,1fr)]">
      {/* brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-[#070b16] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <HeroAtmosphere />

        <div className="relative flex items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3">
            <img
              src="/logo.png"
              alt={BUSINESS.brand}
              className="h-12 w-12 rounded-2xl ring-1 ring-white/20 transition-transform duration-500 group-hover:-rotate-3"
            />
            <span className="text-xl font-bold tracking-tight">{BUSINESS.brand}</span>
          </Link>
          <Link
            to="/"
            className="jw-pencil-underline inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-white"
          >
            <SketchArrowLeft className="h-3.5 w-3.5" />
            {hi ? 'होम' : 'Home'}
          </Link>
        </div>

        <div className="relative max-w-md">
          <span className="jw-stamp text-emerald-300/90">
            <SketchSatellite className="h-3.5 w-3.5" />
            {hi ? 'सेंटिनल-1 · लाइव निगरानी' : 'Sentinel-1 · Live monitoring'}
          </span>

          <h2 className="mt-5 text-3xl font-bold leading-tight xl:text-[2.35rem]">
            {hi ? (
              <>
                ज़मीन हिलने से पहले
                <span className="block text-emerald-300">उसकी खबर रखें</span>
              </>
            ) : (
              <>
                Know the ground
                <span className="block text-emerald-300">before it moves</span>
              </>
            )}
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            {hi
              ? `झरिया कोलफील्ड के लिए सैटेलाइट आधारित भू-धंसाव निगरानी — ${BUSINESS.productType}, ${BUSINESS.legalName} का उत्पाद।`
              : `Satellite-based land subsidence monitoring for the Jharia coalfield — a ${BUSINESS.productType} by ${BUSINESS.legalName}.`}
          </p>

          <ul className="mt-7 space-y-3">
            {POINTS.map((point) => (
              <li key={point.en} className="flex items-start gap-3 text-sm text-slate-300">
                <point.icon className="jw-sketch-draw mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-300/80" />
                <span>{hi ? point.hi : point.en}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <SketchShield className="h-3.5 w-3.5 text-emerald-400/70" />
            {hi
              ? `भुगतान ${BUSINESS.paymentPartner} से — कार्ड विवरण कभी सेव नहीं`
              : `Payments by ${BUSINESS.paymentPartner} — card details never stored`}
          </span>
          <span>· {BUSINESS.supportEmail}</span>
        </div>
      </aside>

      {/* form column */}
      <main className="relative flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:min-h-0 lg:py-14">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 lg:invisible">
            <img
              src="/logo.png"
              alt={BUSINESS.brand}
              className="h-10 w-10 rounded-xl ring-1 ring-slate-900/10 dark:ring-white/15"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {BUSINESS.brand}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle
              glass={false}
              className="border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            />
            <DarkModeToggle />
          </div>
        </div>

        <div className="mx-auto mt-8 w-full max-w-md lg:mt-10">{children}</div>

        <div className="mx-auto mt-8 flex w-full max-w-md flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-gray-500">
          <Link to="/privacy-policy" className="hover:underline">{hi ? 'गोपनीयता' : 'Privacy'}</Link>
          <span>·</span>
          <Link to="/terms-of-service" className="hover:underline">{hi ? 'शर्तें' : 'Terms'}</Link>
          <span>·</span>
          <Link to="/refund-policy" className="hover:underline">{hi ? 'रिफंड' : 'Refunds'}</Link>
          <span>·</span>
          <Link to="/contact" className="hover:underline">{hi ? 'संपर्क' : 'Contact'}</Link>
        </div>
      </main>
    </div>
  );
};

export default AuthShell;
