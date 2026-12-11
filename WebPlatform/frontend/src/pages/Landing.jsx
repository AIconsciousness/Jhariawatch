import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import {
  SketchActivity,
  SketchArrowRight,
  SketchArrowUpRight,
  SketchBell,
  SketchCamera,
  SketchCheck,
  SketchChevronDown,
  SketchClock,
  SketchClose,
  SketchCrack,
  SketchHazard,
  SketchLanguage,
  SketchMap,
  SketchMenu,
  SketchMountain,
  SketchNewspaper,
  SketchPeople,
  SketchPhone,
  SketchPin,
  SketchRefresh,
  SketchSatellite,
  SketchShield,
  SketchUser
} from '../components/SketchIcons';
import LanguageToggle from '../components/LanguageToggle';
import DarkModeToggle from '../components/DarkModeToggle';
import AnimatedCounter from '../components/AnimatedCounter';
import PWAInstallPrompt from '../components/PWAInstallPrompt';
import Reveal from '../components/Reveal';
import HeroAtmosphere from '../components/HeroAtmosphere';
import SubsidenceSketch from '../components/SubsidenceSketch';
import SpotlightCard from '../components/SpotlightCard';
import NewsCard, { NewsSkeleton } from '../components/NewsCard';
import { BUSINESS, allEmails, allPhones, supportMailto, telHref } from '../config/business';
import { useNews, relativeTime } from '../hooks/useNews';
import { useRiskStatistics, formatPopulation } from '../hooks/useRiskStatistics';

const RISK_LEGEND = [
  { key: 'critical', en: 'Critical', hi: 'गंभीर', bar: 'bg-red-500' },
  { key: 'high', en: 'High', hi: 'उच्च', bar: 'bg-orange-500' },
  { key: 'moderate', en: 'Moderate', hi: 'मध्यम', bar: 'bg-amber-400' },
  { key: 'low', en: 'Low', hi: 'कम', bar: 'bg-lime-400' },
  { key: 'stable', en: 'Stable', hi: 'स्थिर', bar: 'bg-emerald-500' }
];

const NAV_LINKS = [
  { href: '#features', en: 'Features', hi: 'सुविधाएं' },
  { href: '#technology', en: 'Technology', hi: 'तकनीक' },
  { href: '#updates', en: 'News', hi: 'समाचार' },
  { href: '#about', en: 'Why it matters', hi: 'क्यों जरूरी' },
  { href: '#faq', en: 'FAQ', hi: 'सवाल-जवाब' }
];

const FEATURES = [
  {
    icon: SketchSatellite,
    en: ['Sentinel-1 monitoring', 'Radar backscatter time-series from ESA Sentinel-1, processed on Google Earth Engine.'],
    hi: ['सेंटिनल-1 निगरानी', 'ESA सेंटिनल-1 का रडार डेटा, Google Earth Engine पर प्रोसेस किया जाता है।']
  },
  {
    icon: SketchMap,
    en: ['Risk map of the coalfield', 'Every mapped zone ranked critical to stable, with its rate of ground movement.'],
    hi: ['कोयला क्षेत्र का जोखिम नक्शा', 'हर ज़ोन गंभीर से स्थिर तक वर्गीकृत, धंसाव दर के साथ।']
  },
  {
    icon: SketchBell,
    en: ['Alerts that reach you', 'Push notifications when risk in your area changes — no refreshing required.'],
    hi: ['आप तक पहुंचने वाली चेतावनी', 'आपके क्षेत्र का जोखिम बदलते ही पुश सूचना — बार-बार देखने की ज़रूरत नहीं।']
  },
  {
    icon: SketchCamera,
    en: ['Report a crack', 'Send a photo of a new crack or sinkhole so the next scan can prioritise it.'],
    hi: ['दरार की रिपोर्ट', 'नई दरार या गड्ढे की फोटो भेजें, अगले स्कैन में उसे प्राथमिकता मिलेगी।']
  },
  {
    icon: SketchShield,
    en: ['Safety guidance', 'What to do before, during and after a subsidence event, in plain language.'],
    hi: ['सुरक्षा मार्गदर्शन', 'धंसाव से पहले, दौरान और बाद में क्या करें — आसान भाषा में।']
  },
  {
    icon: SketchLanguage,
    en: ['Hindi and English', 'The whole product — map labels, alerts, safety steps — in both languages.'],
    hi: ['हिंदी और अंग्रेज़ी', 'पूरा ऐप — नक्शा, चेतावनी, सुरक्षा कदम — दोनों भाषाओं में।']
  }
];

// The four-step story under the sketch. Plain language on purpose: if a line
// needs a glossary it belongs in the technical detail cards further down.
const SKETCH_STEPS = [
  {
    n: '01',
    en: [
      'A pass from the sky',
      "Every six days ESA's Sentinel-1 crosses over Jharia and sends radar pulses down to the ground. Cloud, night or haze — it does not matter."
    ],
    hi: [
      'आसमान से एक नाप',
      'हर छह दिन में ESA का Sentinel-1 झरिया के ऊपर से गुज़रता है और ज़मीन पर रडार की किरणें भेजता है। बादल हो, रात हो या धुंध — फ़र्क नहीं पड़ता।'
    ]
  },
  {
    n: '02',
    en: [
      'How strongly it comes back',
      'The part that bounces back is measured. Rough or smooth, wet or dry — every patch of ground returns its own signature.'
    ],
    hi: [
      'लौटकर आई किरण की ताकत',
      'जो हिस्सा वापस लौटता है, उसकी ताकत नापी जाती है। खुरदरी या चिकनी, गीली या सूखी — ज़मीन का हर टुकड़ा अपना अलग निशान लौटाता है।'
    ]
  },
  {
    n: '03',
    en: [
      'Compared with the last visit',
      'Each 10-metre pixel is lined up against 32+ earlier looks at the same spot. Where the ground sank, the signal drifted steadily in one direction.'
    ],
    hi: [
      'पिछली बार से तुलना',
      'हर 10 मीटर के पिक्सेल को उसी जगह की 32 से ज़्यादा पुरानी नापों से मिलाया जाता है। जहाँ ज़मीन धंसी, वहाँ संकेत लगातार एक ही दिशा में खिसका।'
    ]
  },
  {
    n: '04',
    en: [
      'A number you can act on',
      'That drift becomes a rate in mm/year for every zone — and from that rate, the colour-coded risk map you see in the app.'
    ],
    hi: [
      'एक संख्या, जिस पर काम हो सके',
      'इस खिसकाव से हर ज़ोन की धंसाव दर mm/वर्ष में निकलती है — और उसी दर से वह जोखिम नक्शा बनता है जो आपको ऐप में रंगों में दिखता है।'
    ]
  }
];

const FAQ_ITEMS = [
  {
    en: {
      q: 'Is JhariaWatch free?',
      a: 'Yes. A free account gives you the risk map, the assessment for your own location, alerts and the full safety guide. The Pro and Builder plans add e-mail digests, exportable data and API access — details on the pricing page.'
    },
    hi: {
      q: 'क्या JhariaWatch मुफ़्त है?',
      a: 'हाँ। मुफ़्त खाते में जोखिम नक्शा, आपके स्थान का आकलन, चेतावनियाँ और पूरी सुरक्षा गाइड शामिल है। Pro और Builder प्लान में ई-मेल डाइजेस्ट, डेटा एक्सपोर्ट और API एक्सेस मिलता है — विवरण प्राइसिंग पेज पर।'
    }
  },
  {
    en: {
      q: 'Where does the subsidence data come from?',
      a: 'From ESA Sentinel-1 radar scenes processed on Google Earth Engine, combined with our own risk-zone database for Jharia. Nothing is hand-typed — every figure on this page is read from the same API the app uses.'
    },
    hi: {
      q: 'धंसाव का डेटा कहाँ से आता है?',
      a: 'ESA सेंटिनल-1 रडार सीन से, जिन्हें Google Earth Engine पर प्रोसेस किया जाता है, और झरिया के हमारे जोखिम-ज़ोन डेटाबेस से। कुछ भी हाथ से नहीं लिखा जाता — इस पेज का हर आंकड़ा उसी API से आता है जो ऐप उपयोग करता है।'
    }
  },
  {
    en: {
      q: 'How accurate are the rates?',
      a: 'The live method uses radar backscatter amplitude, which gives roughly ±3–5 mm/yr at zone level. PS-InSAR interferometry — sub-millimetre, building-level — is in development and documented in the technology section.'
    },
    hi: {
      q: 'दरें कितनी सटीक हैं?',
      a: 'मौजूदा तरीका रडार बैकस्कैटर एम्पलीट्यूड पर आधारित है, जो ज़ोन स्तर पर लगभग ±3–5 मिमी/वर्ष सटीकता देता है। PS-InSAR इंटरफेरोमेट्री — सब-मिलीमीटर, इमारत स्तर — विकास में है और तकनीक सेक्शन में विस्तार से बताई गई है।'
    }
  },
  {
    en: {
      q: 'Is this an official evacuation order?',
      a: 'No. JhariaWatch is an information layer. For evacuation and compensation decisions, always follow the district administration, BCCL / Jharia Master Plan authorities and local emergency services.'
    },
    hi: {
      q: 'क्या यह सरकारी विस्थापन आदेश है?',
      a: 'नहीं। JhariaWatch एक सूचना परत है। विस्थापन और मुआवज़े के फैसलों के लिए हमेशा जिला प्रशासन, BCCL / झरिया मास्टर प्लान प्राधिकरण और स्थानीय आपातकालीन सेवाओं के निर्देश मानें।'
    }
  },
  {
    en: {
      q: 'What is the news section?',
      a: 'A live feed of Google News headlines about Jharia, coal-mine fires and land subsidence in India. Each card opens the original publisher. We do not write or edit those stories.'
    },
    hi: {
      q: 'समाचार सेक्शन क्या है?',
      a: 'झरिया, कोयला खदान आग और भारत में भूमि धंसाव से जुड़ी Google News की लाइव फ़ीड। हर कार्ड मूल प्रकाशक की साइट खोलता है। हम इन खबरों को लिखते या बदलते नहीं हैं।'
    }
  }
];

const Landing = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const heroRef = useRef(null);

  const {
    items: news,
    meta: newsMeta,
    loading: newsLoading,
    error: newsError,
    refetch: refetchNews
  } = useNews(6);
  const { stats, loading: statsLoading, error: statsError, refetch: refetchStats } = useRiskStatistics();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Hero "headlamp": the coordinates are written to the section as two custom
  // properties, so the strata reveal and the card parallax move without a
  // single React render.
  //
  //  - mouse / trackpad: the lamp follows the cursor (the nice part)
  //  - touch screens: there is no cursor, so the lamp drifts along a slow path
  //    of its own and a thumb takes it over while a finger is on the hero
  //  - prefers-reduced-motion: nothing moves at all
  useEffect(() => {
    const node = heroRef.current;
    if (!node || typeof window === 'undefined') return undefined;

    const prefers = (query) =>
      window.matchMedia ? window.matchMedia(query).matches : false;

    if (prefers('(prefers-reduced-motion: reduce)')) return undefined;

    let frame = 0;
    let nextX = 0.62;
    let nextY = 0.34;

    const write = () => {
      frame = 0;
      node.style.setProperty('--jw-px', nextX.toFixed(4));
      node.style.setProperty('--jw-py', nextY.toFixed(4));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(write);
    };

    if (prefers('(pointer: fine)')) {
      const onPointerMove = (event) => {
        const rect = node.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        nextX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        nextY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
        schedule();
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        if (frame) cancelAnimationFrame(frame);
      };
    }

    let visible = true;
    let hasTouch = false;
    let lastTouch = 0;
    let lastPaint = 0;
    let touchX = 0.62;
    let touchY = 0.34;

    const onTouch = (event) => {
      const touch =
        (event.touches && event.touches[0]) ||
        (event.changedTouches && event.changedTouches[0]);
      if (!touch) return;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      touchX = Math.min(1, Math.max(0, (touch.clientX - rect.left) / rect.width));
      touchY = Math.min(1, Math.max(0, (touch.clientY - rect.top) / rect.height));
      hasTouch = true;
      lastTouch = Date.now();
    };

    // A slightly damped loop: the lamp wanders, the thumb interrupts, then it
    // picks the wandering back up. Throttled to ~25fps to stay kind to phones.
    const tick = (time) => {
      frame = requestAnimationFrame(tick);
      if (!visible || time - lastPaint < 40) return;
      lastPaint = time;

      if (hasTouch && Date.now() - lastTouch < 2400) {
        nextX = touchX;
        nextY = touchY;
      } else {
        const seconds = time / 1000;
        nextX = 0.5 + 0.28 * Math.sin(seconds * 0.22);
        nextY = 0.42 + 0.16 * Math.sin(seconds * 0.16 + 1.2);
      }

      node.style.setProperty('--jw-px', nextX.toFixed(4));
      node.style.setProperty('--jw-py', nextY.toFixed(4));
    };

    node.addEventListener('touchstart', onTouch, { passive: true });
    node.addEventListener('touchmove', onTouch, { passive: true });

    let observer;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visible = entry.isIntersecting;
          });
        },
        { threshold: 0 }
      );
      observer.observe(node);
    }

    frame = requestAnimationFrame(tick);

    return () => {
      node.removeEventListener('touchstart', onTouch);
      node.removeEventListener('touchmove', onTouch);
      if (observer) observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const riskCounts = stats?.byRiskLevel || {};
  const totalZones = Number(stats?.totalZones) || 0;
  const maxRate = Number(stats?.maxSubsidenceRate) || 0;
  const coveredArea = Math.round(Number(stats?.totalAffectedArea) || 0);
  const populationLabel = formatPopulation(stats?.totalPopulationAtRisk);
  const criticalZones = Number(riskCounts.critical) || 0;
  const highZones = Number(riskCounts.high) || 0;
  const [featureNews, ...restNews] = news;

  // The hero behind the sticky header is dark in both themes, so the header
  // starts with light text and only switches to theme colours once it has a
  // panel behind it.
  const navTone = scrolled
    ? 'text-slate-600 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white'
    : 'text-slate-300 hover:text-white';
  const brandTone = scrolled ? 'text-slate-900 dark:text-white' : 'text-white';
  const quietTone = scrolled
    ? 'text-slate-700 hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800'
    : 'text-slate-200 hover:bg-white/10';

  return (
    <div className="min-h-screen bg-white text-slate-900 transition-colors dark:bg-gray-950 dark:text-gray-100">
      {/* NAV */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-gray-800/80 dark:bg-gray-950/85'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <img
              src="/logo.png"
              alt={BUSINESS.brand}
              className="h-12 w-12 rounded-2xl ring-1 ring-slate-900/10 transition-transform duration-500 group-hover:-rotate-3 dark:ring-white/20 sm:h-[3.25rem] sm:w-[3.25rem]"
            />
            <span className={`text-xl font-bold tracking-tight sm:text-[1.4rem] ${brandTone}`}>
              {BUSINESS.brand}
            </span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`jw-pencil-underline text-sm font-medium transition ${navTone}`}
              >
                {hi ? link.hi : link.en}
              </a>
            ))}
            <Link
              to="/pricing"
              className={`jw-pencil-underline text-sm font-medium transition ${navTone}`}
            >
              {hi ? 'प्राइसिंग' : 'Pricing'}
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <LanguageToggle className={scrolled ? 'text-slate-500 dark:text-gray-400' : 'text-slate-300'} />
            <DarkModeToggle />
            <span
              aria-hidden="true"
              className={`mx-1 h-6 w-px ${scrolled ? 'bg-slate-300/80 dark:bg-gray-700' : 'bg-white/20'}`}
            />
            <Link
              to="/login"
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                scrolled
                  ? 'border-slate-300 text-slate-700 hover:-translate-y-px hover:border-slate-400 hover:bg-white hover:shadow-[2px_2px_0_rgba(15,23,42,0.06)] dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800'
                  : 'border-white/25 bg-white/5 text-white backdrop-blur-sm hover:-translate-y-px hover:border-white/45 hover:bg-white/10'
              }`}
            >
              <SketchUser className="h-4 w-4" />
              {hi ? 'लॉगिन' : 'Login'}
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-px hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
            >
              {hi ? 'मुफ़्त खाता' : 'Get started'}
            </Link>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <DarkModeToggle />
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={hi ? 'मेन्यू' : 'Menu'}
              className={`rounded-lg p-2 transition ${quietTone}`}
            >
              {menuOpen ? <SketchClose className="h-5 w-5" /> : <SketchMenu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div
          className={`overflow-hidden border-slate-200 bg-white/95 backdrop-blur-xl transition-all duration-300 dark:border-gray-800 dark:bg-gray-950/95 lg:hidden ${
            menuOpen ? 'max-h-96 border-t' : 'max-h-0'
          }`}
        >
          <div className="flex flex-col gap-1 px-4 py-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {hi ? link.hi : link.en}
              </a>
            ))}
            <Link
              to="/pricing"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {hi ? 'प्राइसिंग' : 'Pricing'}
            </Link>
            <Link
              to="/news"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {hi ? 'सभी समाचार' : 'All news'}
            </Link>
            <div className="mt-2 flex items-center gap-2 border-t border-slate-200 pt-3 dark:border-gray-800">
              <LanguageToggle className="text-slate-500 dark:text-gray-400" />
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-gray-700 dark:text-gray-300"
              >
                <SketchUser className="h-4 w-4" />
                {hi ? 'लॉगिन' : 'Login'}
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
              >
                {hi ? 'मुफ़्त खाता' : 'Get started'}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section
        ref={heroRef}
        className="relative isolate overflow-hidden bg-[#070b16] pb-20 pt-32 text-white sm:pb-24 sm:pt-36"
      >
        <div
          className="jw-grid-mask pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.32) 1px, transparent 1px)',
            backgroundSize: '64px 64px'
          }}
        />
        <div className="jw-blob pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-emerald-500/20 blur-[120px]" />
        <div className="jw-blob-slow pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-sky-500/15 blur-[120px]" />
        <HeroAtmosphere />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-white dark:to-gray-950" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8">
          <div>
            <span className="jw-stamp-hand text-emerald-300/90">
              <SketchSatellite className="h-4 w-4 -rotate-6" />
              <span className="jw-hand text-[13px] leading-none">
                {hi ? 'हर छह दिन, झरिया की नई नाप' : 'Jharia, re-measured every six days'}
              </span>
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              {hi ? 'ज़मीन धंसने से पहले ' : 'Know the ground '}
              <span className="jw-hand bg-gradient-to-br from-emerald-200 via-emerald-300 to-teal-400 bg-clip-text text-[1.08em] text-transparent">
                {hi ? 'जानिए' : 'before it moves'}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {hi
                ? 'झरिया कोयला क्षेत्र के लिए सैटेलाइट आधारित भूमि-धंसाव निगरानी। ज़ोन-वार जोखिम, आपके इलाके का आकलन, और समय पर चेतावनी — हिंदी और अंग्रेज़ी में।'
                : 'Satellite-based land subsidence monitoring for the Jharia coalfield. Zone-level risk, an assessment for your own address, and timely alerts — in Hindi and English.'}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_18px_40px_-18px_rgba(16,185,129,0.85)] transition hover:bg-emerald-400"
              >
                {hi ? 'मुफ़्त में शुरू करें' : 'Start free — check my area'}
              </Link>
              <a
                href="#updates"
                className="group inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-white/35 hover:bg-white/10"
              >
                <SketchNewspaper className="h-[1.15rem] w-[1.15rem] text-slate-300 transition-colors group-hover:text-white" />
                {hi ? 'आज की खबरें' : "Today's coalfield news"}
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              {[
                hi ? 'मुफ़्त प्लान उपलब्ध' : 'Free plan available',
                hi ? 'कार्ड की ज़रूरत नहीं' : 'No card required',
                hi ? 'हिंदी + English' : 'हिंदी + English'
              ].map((line) => (
                <span key={line} className="inline-flex items-center gap-1.5">
                  <SketchCheck className="h-4 w-4 text-emerald-400" />
                  {line}
                </span>
              ))}
            </div>
          </div>

          <div className="relative jw-parallax">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-emerald-500/20 via-transparent to-amber-400/15 blur-2xl" />
            <div className="jw-fieldcard jw-taped relative rounded-3xl border border-white/12 bg-[#0a0e16]/85 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="jw-hand text-[15px] leading-tight text-slate-200">
                    {hi ? 'आज ज़मीन क्या कह रही है' : 'What the ground says today'}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                    {hi ? 'झरिया · हाल की नाप' : 'Jharia · latest reading'}
                  </p>
                </div>
                <span className="jw-stamp-hand flex-shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300/90">
                  <SketchCheck className="h-3.5 w-3.5" />
                  {hi ? 'ताज़ा' : 'fresh'}
                </span>
              </div>

              {statsLoading ? (
                <div className="mt-5 space-y-3">
                  {[0, 1, 2, 3].map((row) => (
                    <div key={row} className="h-12 animate-pulse rounded-xl bg-white/5" />
                  ))}
                </div>
              ) : statsError ? (
                <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs leading-relaxed text-slate-400">
                    {hi
                      ? 'लाइव आंकड़े अभी उपलब्ध नहीं हैं। आपका अपना क्षेत्र जोखिम जांचने के लिए मुफ़्त खाता बनाएं।'
                      : 'Live figures are unavailable right now. Create a free account to check the risk for your own location.'}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={refetchStats}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/10"
                    >
                      <SketchRefresh className="h-3.5 w-3.5" />
                      {hi ? 'फिर कोशिश' : 'Retry'}
                    </button>
                    <Link
                      to="/register"
                      className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
                    >
                      {hi ? 'मुफ़्त खाता' : 'Free account'}
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <dl className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      {
                        label: hi ? 'गंभीर ज़ोन' : 'Critical zones',
                        value: criticalZones,
                        accent: 'text-red-300'
                      },
                      {
                        label: hi ? 'उच्च जोखिम ज़ोन' : 'High-risk zones',
                        value: highZones,
                        accent: 'text-orange-300'
                      },
                      {
                        label: hi ? 'मैप क्षेत्र (किमी²)' : 'Mapped area (km²)',
                        value: coveredArea,
                        accent: 'text-sky-300'
                      },
                      {
                        label: hi ? 'अधिकतम धंसाव' : 'Peak subsidence',
                        value: Number(maxRate.toFixed(1)),
                        suffix: ' mm/yr',
                        accent: 'text-amber-300'
                      }
                    ].map((cell) => (
                      <div
                        key={cell.label}
                        className="rounded-2xl border border-white/10 bg-slate-950/40 px-3.5 py-3"
                      >
                        <dd className={`text-xl font-bold ${cell.accent}`}>
                          <AnimatedCounter end={cell.value} suffix={cell.suffix || ''} duration={1400} />
                        </dd>
                        <dt className="mt-0.5 text-[11px] font-medium leading-tight text-slate-400">
                          {cell.label}
                        </dt>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      <span>{hi ? 'ज़ोन वितरण' : 'Zone distribution'}</span>
                      <span>
                        {totalZones} {hi ? 'ज़ोन' : 'zones'}
                      </span>
                    </div>
                    <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      {RISK_LEGEND.map((item) => {
                        const count = Number(riskCounts[item.key]) || 0;
                        const width = totalZones ? (count / totalZones) * 100 : 0;
                        if (!width) return null;
                        return (
                          <span
                            key={item.key}
                            className={`${item.bar} h-full transition-all duration-700`}
                            style={{ width: `${width}%` }}
                            title={`${hi ? item.hi : item.en}: ${count}`}
                          />
                        );
                      })}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
                      {RISK_LEGEND.map((item) => (
                        <span
                          key={item.key}
                          className="inline-flex items-center gap-1.5 text-[10px] text-slate-400"
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${item.bar}`} />
                          {hi ? item.hi : item.en}
                          <span className="text-slate-500">{Number(riskCounts[item.key]) || 0}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <p className="text-[11px] leading-snug text-slate-500">
                      {populationLabel
                        ? hi
                          ? `मैप क्षेत्रों में ~${populationLabel} लोग`
                          : `~${populationLabel} people in mapped zones`
                        : hi
                          ? 'आंकड़े लाइव API से आते हैं'
                          : 'Numbers refresh from the live API'}
                    </p>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-emerald-300 transition hover:text-emerald-200"
                    >
                      {hi ? 'अपना क्षेत्र देखें' : 'Check my area'}
                      <SketchArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 hover:-translate-y-0.5" />
                    </Link>
                  </div>

                </>
              )}
            </div>
          </div>

        </div>
      </section>

      {/* TICKER */}
      {news.length > 0 ? (
        <div className="border-b border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-950">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <span className="flex flex-shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <SketchActivity className="h-3.5 w-3.5" />
              {hi ? 'लाइव' : 'Live'}
            </span>
            <div className="jw-marquee relative min-w-0 flex-1">
              <div className="jw-marquee-track gap-10">
                {[...news, ...news].map((item, index) => (
                  <a
                    key={`${item.id}-${index}`}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="whitespace-nowrap text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-gray-400 dark:hover:text-white"
                  >
                    {item.title}
                    <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.source}
                    </span>
                  </a>
                ))}
              </div>
            </div>
            <Link
              to="/news"
              className="hidden flex-shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400 sm:inline-flex"
            >
              {hi ? 'सभी खबरें' : 'All news'}
              <SketchArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : null}

      {/* FEATURES */}
      <section id="features" className="relative bg-white py-20 dark:bg-gray-950 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              <span className="h-px w-6 bg-emerald-600/60 dark:bg-emerald-400/60" />
              {hi ? 'क्या मिलता है' : 'What you get'}
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {hi ? 'एक ऐप, पूरा जोखिम चित्र' : 'One app, the whole risk picture'}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-gray-400">
              {hi
                ? 'सैटेलाइट डेटा से लेकर आपके मोहल्ले तक — हर परत एक ही जगह, बिना तकनीकी शब्दजाल के।'
                : 'From satellite passes down to your own street — every layer in one place, without the jargon.'}
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const copy = hi ? feature.hi : feature.en;
              const Icon = feature.icon;
              return (
                <Reveal key={copy[0]} delay={index * 70}>
                  <SpotlightCard className="jw-spot group h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_24px_50px_-30px_rgba(15,23,42,0.5)] dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
                    <div className="jw-paper-tile inline-flex h-[3.25rem] w-[3.25rem] -rotate-2 items-center justify-center text-slate-800 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105 dark:text-slate-100">
                      <Icon className="jw-redraw h-8 w-8" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                      {copy[0]}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
                      {copy[1]}
                    </p>
                    <span className="mt-4 block h-px w-8 bg-slate-300 transition-all duration-500 group-hover:w-16 group-hover:bg-emerald-500 dark:bg-gray-700 dark:group-hover:bg-emerald-400" />
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="relative overflow-hidden border-y border-slate-200 bg-slate-50 py-14 dark:border-gray-800 dark:bg-gray-900">
        <div className="jw-blob pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                value: totalZones,
                suffix: '',
                label: hi ? 'मैप किए गए जोखिम ज़ोन' : 'Risk zones mapped',
                icon: SketchPin,
                tone: 'text-emerald-600 dark:text-emerald-400'
              },
              {
                value: coveredArea,
                suffix: ' km²',
                label: hi ? 'समीक्षित क्षेत्र' : 'Area under review',
                icon: SketchMountain,
                tone: 'text-sky-600 dark:text-sky-400'
              },
              {
                value: Math.round(Number(stats?.totalPopulationAtRisk) || 0),
                suffix: '',
                label: hi ? 'मैप ज़ोन में रहने वाले लोग' : 'People in mapped zones',
                icon: SketchPeople,
                tone: 'text-amber-600 dark:text-amber-400'
              },
              {
                value: Number(maxRate.toFixed(1)),
                suffix: ' mm/yr',
                label: hi ? 'अधिकतम धंसाव दर' : 'Peak subsidence rate',
                icon: SketchHazard,
                tone: 'text-red-600 dark:text-red-400'
              }
            ].map((stat, index) => (
              <Reveal key={stat.label} delay={index * 80}>
                <div className="group h-full rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700">
                  <stat.icon className="jw-redraw h-6 w-6" />
                  <p className={`mt-3 text-2xl font-bold tracking-tight ${stat.tone}`}>
                    {statsLoading ? (
                      <span className="inline-block h-7 w-20 animate-pulse rounded bg-slate-100 dark:bg-gray-800" />
                    ) : statsError ? (
                      <span className="text-slate-300 dark:text-gray-600">—</span>
                    ) : (
                      <AnimatedCounter end={stat.value} suffix={stat.suffix} duration={1600} />
                    )}
                  </p>
                  <p className="mt-1 text-xs font-medium leading-snug text-slate-500 dark:text-gray-400">
                    {stat.label}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-slate-500 dark:text-gray-500">
            {hi
              ? 'स्रोत: /api/risk/statistics — वही डेटा जो डैशबोर्ड दिखाता है। सैटेलाइट प्रोसेसिंग: ESA सेंटिनल-1 · Google Earth Engine.'
              : 'Source: /api/risk/statistics — the same numbers the dashboard renders. Satellite processing: ESA Sentinel-1 · Google Earth Engine.'}
          </p>
        </div>
      </section>

      {/* UPDATES */}
      <section id="updates" className="bg-white py-20 dark:bg-gray-950 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <Reveal className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-600 dark:bg-red-500/10 dark:text-red-400">
                <span className="jw-pulse-dot h-1.5 w-1.5 rounded-full bg-red-500" />
                {hi ? 'लाइव समाचार' : 'Live news feed'}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {hi ? 'झरिया की ताज़ा खबरें' : 'Coalfield news & updates'}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-gray-400">
                {hi
                  ? 'खदान आग, धंसाव, पुनर्वास और नीति से जुड़ी असली खबरें — सीधे Google News से। हर कार्ड मूल प्रकाशक पर खुलता है।'
                  : 'Real coverage of mine fires, subsidence, rehabilitation and policy, pulled straight from Google News. Every card opens the original publisher.'}
              </p>
            </Reveal>
            <div className="flex flex-shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={refetchNews}
                disabled={newsLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <SketchRefresh className={`h-4 w-4 ${newsLoading ? 'animate-spin' : ''}`} />
                {hi ? 'रीफ़्रेश' : 'Refresh'}
              </button>
              <Link
                to="/news"
                className="group inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
              >
                {hi ? 'सभी खबरें' : 'All updates'}
                <SketchArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {newsError ? (
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <SketchHazard className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  {hi ? 'खबरें अभी लोड नहीं हो पाईं' : 'Could not load the news feed'}
                </p>
                <p className="mt-1 text-sm text-amber-800/80 dark:text-amber-200/70">
                  {hi
                    ? 'Google News स्रोत से अस्थायी रुकावट। कुछ देर बाद रीफ़्रेश करें।'
                    : 'Temporary interruption from the Google News source. Try refreshing in a moment.'}
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {newsLoading && !featureNews ? (
              <>
                <NewsSkeleton variant="feature" />
                {[0, 1, 2].map((key) => (
                  <NewsSkeleton key={key} />
                ))}
              </>
            ) : (
              <>
                {featureNews ? (
                  <Reveal className="sm:col-span-2 lg:col-span-2">
                    <NewsCard item={featureNews} language={language} variant="feature" />
                  </Reveal>
                ) : null}
                {restNews.slice(0, 4).map((item, index) => (
                  <Reveal key={item.id} delay={index * 60}>
                    <NewsCard item={item} language={language} />
                  </Reveal>
                ))}
              </>
            )}
          </div>

          {newsMeta.fetchedAt ? (
            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-gray-500">
              <SketchClock className="h-3.5 w-3.5" />
              {hi ? 'अंतिम सिंक' : 'Last synced'} {relativeTime(newsMeta.fetchedAt, language)}
              <span className="text-slate-400">·</span>
              {newsMeta.cached
                ? hi
                  ? 'कैश्ड फ़ीड (15 मिनट)'
                  : 'cached feed (15 min)'
                : hi
                  ? 'लाइव फ़ेच'
                  : 'live fetch'}
              <span className="text-slate-400">·</span>
              {hi ? 'स्रोत: Google News' : 'Source: Google News'}
            </p>
          ) : null}

        </div>
      </section>

      {/* TECHNOLOGY */}
      <section id="technology" className="relative overflow-hidden bg-[#0d0f14] py-20 text-white sm:py-24">
        <div className="jw-blob pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="jw-hand text-[15px] text-emerald-300/80">
              {hi ? 'कैसे नापते हैं' : 'How we measure'}
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-white sm:text-4xl">
              {hi
                ? 'ज़मीन धंस रही है — पता कैसे चलता है?'
                : 'The ground is sinking. How would anyone know?'}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-400 sm:text-base">
              {hi
                ? 'पहले स्केच, फिर शब्द। चार कदमों में पूरी कहानी — और नीचे तकनीकी ब्यौरा उनके लिए जो गहराई तक जाना चाहें।'
                : 'Sketch first, words after. The whole story in four steps — with the full technical detail kept further down for anyone who wants to go deeper.'}
            </p>
          </Reveal>

          <Reveal delay={60} className="mt-10">
            <SubsidenceSketch language={language} />
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {SKETCH_STEPS.map((step, index) => {
              const copy = hi ? step.hi : step.en;
              return (
                <Reveal key={step.n} delay={index * 70}>
                  <div className="flex h-full gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
                    <span className="jw-hand mt-0.5 text-2xl leading-none text-emerald-300/70">
                      {step.n}
                    </span>
                    <div>
                      <h3 className="jw-hand text-[17px] leading-snug text-white">{copy[0]}</h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-stone-400">{copy[1]}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={60} className="mt-14">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-white/10" />
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone-600">
                {hi ? 'तकनीकी विवरण' : 'Technical detail'}
              </p>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <p className="mx-auto mt-3 max-w-xl text-center text-xs leading-relaxed text-stone-500">
              {hi
                ? 'जो गहराई तक जाना चाहें उनके लिए — वही बात, बिना लाग-लपेट।'
                : 'For anyone who wants the unfiltered version — the same story, none of the simplifications.'}
            </p>
          </Reveal>

          <Reveal delay={80} className="mt-12">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-[11px] text-stone-600">01</span>
                <div>
                  <h3 className="text-lg font-semibold text-white sm:text-xl">
                    {hi ? 'बैकस्कैटर एम्पलीट्यूड विश्लेषण' : 'Backscatter amplitude analysis'}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-stone-500">
                    Sentinel-1 GRD &middot; C-band 5.6 GHz &middot; VV/VH &middot; 6-day revisit &middot; ±3-5 mm/yr
                    <span className="ml-2 text-emerald-400">{hi ? '— सक्रिय' : '— currently active'}</span>
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-stone-300">
                {hi
                  ? 'Sentinel-1 हर 6 दिन में झरिया के ऊपर से C-band माइक्रोवेव भेजता है और परावर्तित सिग्नल की शक्ति — बैकस्कैटर एम्पलीट्यूड — दर्ज करता है। कोयला सीम के ऊपर की ज़मीन धंसने पर सतह की बनावट और डाइइलेक्ट्रिक गुण बदलते हैं, जिससे एम्पलीट्यूड में मापनीय अंतर आता है। 32+ टाइम-सीरीज़ सीन पर प्रति-पिक्सेल लीनियर रिग्रेशन से धंसाव दर mm/वर्ष में निकाली जाती है।'
                  : 'Every 6 days Sentinel-1 passes over Jharia transmitting C-band microwave pulses; the reflected portion is recorded as backscatter amplitude. When ground above a coal seam subsides, surface roughness and dielectric properties shift, producing a measurable amplitude change. Per-pixel linear regression across 32+ time-series scenes on Google Earth Engine yields a subsidence rate in mm/year per location.'}
              </p>
              <div className="mt-5 border-l border-white/10 pl-5">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-stone-600">
                  {hi ? 'प्रक्रिया पाइपलाइन' : 'Processing pipeline'}
                </p>
                {[
                  'Sentinel-1 GRD acquisition → Google Earth Engine import',
                  'VV/VH multi-temporal stack → Lee speckle filter',
                  'Per-pixel linear regression → subsidence rate (mm/yr)',
                  'Rate raster → risk zone classification → backend API'
                ].map((step, index) => (
                  <div key={step} className="mb-2 flex items-start gap-3">
                    <span className="mt-0.5 flex-shrink-0 font-mono text-[10px] text-stone-700">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-xs text-stone-400">{step}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
                <span className="text-stone-400">{hi ? 'सीमा — ' : 'Limitation — '}</span>
                {hi
                  ? 'यह अप्रत्यक्ष माप है। एम्पलीट्यूड परिवर्तन, सतह विरूपण का प्रॉक्सी है — सीधा विस्थापन नहीं। अनिश्चितता लगभग ±5 mm है। ज़ोन-स्तरीय जोखिम मैपिंग के लिए उपयुक्त।'
                  : 'Amplitude change is a proxy for deformation, not direct displacement. Uncertainty is approximately ±5 mm. Suitable for zone-level risk mapping, not building-level precision.'}
              </p>
            </div>
          </Reveal>

          <Reveal delay={80} className="mt-5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-7">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-[11px] text-stone-600">02</span>
                <div>
                  <h3 className="text-lg font-semibold text-white sm:text-xl">PS-InSAR Interferometry</h3>
                  <p className="mt-1 font-mono text-[11px] text-stone-500">
                    Sentinel-1 SLC &middot; Phase analysis &middot; 20-30 scenes min. &middot; &lt;1 mm/yr
                    <span className="ml-2 text-sky-400">{hi ? '— विकास में' : '— in development'}</span>
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-stone-300">
                {hi
                  ? 'PS-InSAR एम्पलीट्यूड की बजाय रडार सिग्नल के फेज़ का उपयोग करता है। दो SAR अधिग्रहणों के बीच का इंटरफेरोमेट्रिक फेज़ सीधे लाइन-ऑफ-साइट विस्थापन को एनकोड करता है। Persistent Scatterers — इमारतें, खंभे, चट्टानें — वे बिंदु हैं जिनका फेज़ वर्षों तक सुसंगत रहता है। हज़ारों ऐसे बिंदुओं को ट्रैक करके सब-मिलीमीटर विस्थापन टाइम-सीरीज़ निकाली जाती है।'
                  : 'PS-InSAR uses the phase of the complex SAR signal, not amplitude. The interferometric phase between two acquisitions directly encodes line-of-sight displacement. Persistent Scatterers — building facades, pylons, exposed rock — maintain phase coherence over years. Tracking thousands of these points yields sub-millimetre displacement time-series at each location, far exceeding amplitude-based precision.'}
              </p>
              <div className="mt-5 border-l border-white/10 pl-5">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-stone-600">
                  {hi ? 'प्रक्रिया पाइपलाइन' : 'Processing pipeline'}
                </p>
                {[
                  'SLC stack (20+ scenes) → precise coregistration to single master',
                  'Amplitude dispersion index → Persistent Scatterer candidate selection',
                  'Differential interferograms for all pairs → SNAPHU phase unwrapping',
                  'Atmospheric Phase Screen removal → final mm/yr velocity map'
                ].map((step, index) => (
                  <div key={step} className="mb-2 flex items-start gap-3">
                    <span className="mt-0.5 flex-shrink-0 font-mono text-[10px] text-stone-700">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-xs text-stone-400">{step}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
                <span className="text-stone-400">{hi ? 'क्यों जरूरी — ' : 'Why this matters — '}</span>
                {hi
                  ? 'बैकस्कैटर ज़ोन-स्तरीय जोखिम पहचान के लिए पर्याप्त है। PS-InSAR प्रत्येक इमारत के स्तर पर विस्थापन मैप तैयार करेगा — जिससे प्रभावित परिवारों की सटीक पहचान और निकासी योजना संभव होगी।'
                  : 'Backscatter is sufficient for zone-level risk identification. PS-InSAR will produce displacement maps at individual building resolution, enabling precise targeting of at-risk households and evidence-based evacuation planning.'}
              </p>
            </div>
          </Reveal>

          <Reveal delay={120} className="mt-5">
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <div className="border-b border-white/10 bg-white/5 px-6 py-3">
                <p className="font-mono text-[10px] uppercase tracking-widest text-stone-500">
                  {hi ? 'तुलनात्मक सारांश' : 'Method comparison'}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-xs">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="w-1/3 px-6 py-3 text-left font-mono text-[10px] uppercase tracking-wider text-stone-600">
                        {hi ? 'मापदंड' : 'Parameter'}
                      </th>
                      <th className="px-5 py-3 text-left font-mono text-[10px] uppercase tracking-wider text-stone-500">
                        {hi ? 'बैकस्कैटर (चालू)' : 'Backscatter (active)'}
                      </th>
                      <th className="px-5 py-3 text-left font-mono text-[10px] uppercase tracking-wider text-stone-500">
                        PS-InSAR ({hi ? 'योजनाबद्ध' : 'planned'})
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {[
                      [hi ? 'माप का आधार' : 'Measurement basis', 'Amplitude (reflected intensity)', 'Phase (wave shift)'],
                      [hi ? 'सटीकता' : 'Accuracy', '±3-5 mm/yr', '<1 mm/yr'],
                      [hi ? 'स्थानिक विभेदन' : 'Spatial detail', 'Zone-level (10 m pixel)', 'Point-level (individual PS)'],
                      [hi ? 'आवश्यक डेटा' : 'Required data', 'Sentinel-1 GRD', 'Sentinel-1 SLC (complex)'],
                      [hi ? 'न्यूनतम सीन' : 'Min. scenes', '6-10', '20-30'],
                      [hi ? 'स्थिति' : 'Status', hi ? 'लाइव' : 'Live', hi ? 'रोडमैप' : 'Roadmap']
                    ].map(([label, current, planned]) => (
                      <tr key={label}>
                        <td className="px-6 py-3 font-mono text-[10px] text-stone-500">{label}</td>
                        <td className="px-5 py-3 text-stone-300">{current}</td>
                        <td className="px-5 py-3 text-stone-400">{planned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

        </div>
      </section>

      {/* ABOUTFAQ */}
      <section id="about" className="bg-white py-20 dark:bg-gray-950 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <div className="relative">
                <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-gray-800">
                  <img
                    src="/assets/opencast-coal-jharia.jpg"
                    alt={hi ? 'झरिया में ओपनकास्ट कोयला खदान' : 'Opencast coal mine in Jharia'}
                    className="h-72 w-full object-cover transition-transform duration-700 hover:scale-[1.03] sm:h-80"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-8 -right-4 w-40 overflow-hidden rounded-2xl border-4 border-white shadow-xl dark:border-gray-950 sm:-right-6 sm:w-48">
                  <img
                    src="/assets/jharia-fire.jpg"
                    alt={hi ? 'झरिया में भूमिगत कोयला आग' : 'Underground coal fire in Jharia'}
                    className="h-28 w-full object-cover sm:h-32"
                    loading="lazy"
                  />
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-slate-950/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur">
                  {hi ? 'झरिया · धनबाद' : 'Jharia · Dhanbad'}
                </span>
              </div>
            </Reveal>

            <Reveal delay={100}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                {hi ? 'क्यों जरूरी है' : 'Why it matters'}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {hi ? 'ज़मीन के नीचे आग, ऊपर घर' : 'Fire below, homes above'}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-gray-400">
                {hi
                  ? 'झरिया भारत का सबसे बड़ा कोकिंग कोयला क्षेत्र है। 1916 से दर्ज भूमिगत आग और दशकों की खनन गतिविधि ने बस्तियों के नीचे की ज़मीन को कमज़ोर कर दिया है — दरारें, झुकाव और अचानक धंसाव आम बात हो गई है।'
                  : 'Jharia holds India’s largest coking coal reserves. Underground fires documented since 1916 and a century of mining have weakened the ground under its settlements — cracks, tilting and sudden collapse are routine.'}
              </p>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-gray-400">
                {hi
                  ? 'जानकारी समय पर मिले तो नुकसान टाला जा सकता है। इसीलिए हम सैटेलाइट डेटा को आसान भाषा में बदलकर सीधे उस परिवार तक पहुंचाते हैं जिसे इसकी सबसे ज़्यादा जरूरत है।'
                  : 'Timely information is what turns a disaster into a close call. That is why we translate satellite data into plain language and push it straight to the families who need it most.'}
              </p>

              <div className="mt-7 space-y-3">
                {[
                  {
                    icon: SketchCrack,
                    title: hi ? 'संरचनात्मक क्षति' : 'Structural damage',
                    body: hi
                      ? 'घरों और इमारतों में दरारें, झुकाव और गिरने का खतरा'
                      : 'Cracks, tilting and collapse risk for homes and buildings'
                  },
                  {
                    icon: SketchPeople,
                    title: hi ? 'सामाजिक प्रभाव' : 'Social impact',
                    body: hi
                      ? 'परिवारों का विस्थापन और आजीविका पर असर'
                      : 'Displacement of families and impact on livelihoods'
                  },
                  {
                    icon: SketchHazard,
                    title: hi ? 'पर्यावरणीय खतरे' : 'Environmental hazards',
                    body: hi
                      ? 'भूमिगत आग, प्रदूषण और जल स्रोतों को नुकसान'
                      : 'Underground fires, pollution and damage to water sources'
                  }
                ].map((item) => (
                  <div
                    key={item.title}
                    className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-slate-300 hover:bg-white dark:border-gray-800 dark:bg-gray-900/60 dark:hover:border-gray-700"
                  >
                    <item.icon className="jw-redraw mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-gray-400">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          <div id="faq" className="mt-24 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                FAQ
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {hi ? 'अक्सर पूछे जाने वाले सवाल' : 'Questions people actually ask'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
                {hi
                  ? 'कुछ और पूछना है? हमें कॉल करें या ई-मेल भेजें — संपर्क विवरण नीचे हैं।'
                  : 'Something else on your mind? Call or e-mail us — the details are in the footer below.'}
              </p>
              <Link
                to="/contact"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
              >
                {hi ? 'संपर्क करें' : 'Contact us'}
                <SketchArrowUpRight className="h-4 w-4 transition-transform duration-300 hover:-translate-y-0.5" />
              </Link>
            </Reveal>

            <div className="space-y-3">
              {FAQ_ITEMS.map((entry, index) => {
                const copy = hi ? entry.hi : entry.en;
                const open = openFaq === index;
                return (
                  <Reveal key={copy.q} delay={index * 60}>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? -1 : index)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                      >
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {copy.q}
                        </span>
                        <SketchChevronDown
                          className={`h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-300 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <div
                        className={`grid transition-all duration-300 ease-out ${
                          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
                            {copy.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

        </div>
      </section>

      {/* CTAFOOTER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-700 py-16 text-white sm:py-20">
        <div className="jw-grid-mask pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '48px 48px'
          }}
        />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {hi ? 'आज ही अपने क्षेत्र का जोखिम देखें' : 'Check your area’s risk today'}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              {hi
                ? 'मुफ़्त खाता बनाइए, अपना स्थान जोड़िए और तुरंत जानिए आपका मोहल्ला किस जोखिम श्रेणी में है — साथ में सुरक्षा कदम और लाइव खबरें।'
                : 'Create a free account, add your location, and immediately see which risk band your neighbourhood falls in — along with safety steps and live news.'}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-emerald-800 shadow-lg transition hover:bg-emerald-50"
              >
                {hi ? 'मुफ़्त खाता बनाएं' : 'Create free account'}
                <SketchArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                {hi ? 'प्लान और कीमत' : 'Plans & pricing'}
              </Link>
              <a
                href={telHref(allPhones()[0])}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <SketchPhone className="h-4 w-4" />
                {allPhones()[0]}
              </a>
            </div>
            <p className="mt-5 text-xs text-white/70">
              {hi ? 'सोम–शनि, 10:00–18:00 IST' : 'Mon–Sat, 10:00–18:00 IST'} ·{' '}
              {hi ? 'आपातकाल में पहले स्थानीय प्रशासन को सूचित करें' : 'In an emergency, alert local authorities first'}
            </p>
          </Reveal>
        </div>
      </section>

      <footer className="bg-[#070b16] py-14 text-slate-400">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:gap-10 lg:grid-cols-6">
            <div className="col-span-2 lg:col-span-2">
              <div className="flex items-center gap-3">
                <img src="/logo.png" alt={BUSINESS.brand} className="h-11 w-11 rounded-xl ring-1 ring-white/15" />
                <span className="text-xl font-bold text-white">{BUSINESS.brand}</span>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed">{BUSINESS.productSummary}</p>
              <p className="mt-4 text-[11px] uppercase tracking-[0.12em] text-slate-500">
                {BUSINESS.productType} &bull; {BUSINESS.legalName}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {hi ? 'उत्पाद' : 'Product'}
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><a href="#features" className="transition hover:text-white">{hi ? 'सुविधाएं' : 'Features'}</a></li>
                <li><a href="#technology" className="transition hover:text-white">{hi ? 'तकनीक' : 'Technology'}</a></li>
                <li><Link to="/pricing" className="transition hover:text-white">{hi ? 'प्राइसिंग' : 'Pricing'}</Link></li>
                <li><Link to="/register" className="transition hover:text-white">{hi ? 'मुफ़्त खाता' : 'Free account'}</Link></li>
                <li><Link to="/dashboard" className="transition hover:text-white">{hi ? 'डैशबोर्ड' : 'Dashboard'}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {hi ? 'समाचार' : 'News'}
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><a href="#updates" className="transition hover:text-white">{hi ? 'ताज़ा खबरें' : 'Latest updates'}</a></li>
                <li><Link to="/news" className="transition hover:text-white">{hi ? 'सभी खबरें' : 'All news'}</Link></li>
                <li><a href="#faq" className="transition hover:text-white">FAQ</a></li>
                <li><Link to="/contact" className="transition hover:text-white">{hi ? 'संपर्क' : 'Contact'}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {hi ? 'कानूनी' : 'Legal'}
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/terms-of-service" className="transition hover:text-white">{hi ? 'सेवा की शर्तें' : 'Terms of service'}</Link></li>
                <li><Link to="/privacy-policy" className="transition hover:text-white">{hi ? 'गोपनीयता नीति' : 'Privacy policy'}</Link></li>
                <li><Link to="/refund-policy" className="transition hover:text-white">{hi ? 'रिफंड नीति' : 'Refund policy'}</Link></li>
                <li><Link to="/cookie-policy" className="transition hover:text-white">{hi ? 'कुकी नीति' : 'Cookie policy'}</Link></li>
              </ul>
            </div>

            {/* Legal and Contact share the last phone row (two columns), the
                same way Product and News share the one above. */}
            <div className="min-w-0">
              <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {hi ? 'संपर्क' : 'Contact'}
              </h4>
              <ul className="mt-4 space-y-2.5 text-[13px] sm:text-sm">
                {allPhones().map((number) => (
                  <li key={number}>
                    <a href={telHref(number)} className="inline-flex items-center gap-2 transition hover:text-white">
                      <SketchPhone className="h-3.5 w-3.5 flex-shrink-0" />
                      {number}
                    </a>
                  </li>
                ))}
                {allEmails().map((email, index) => (
                  <li key={email}>
                    <a
                      href={index === 0 ? supportMailto('JhariaWatch support') : `mailto:${email}`}
                      className="inline-flex items-start gap-2 break-all transition hover:text-white"
                    >
                      <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-slate-600" />
                      {email}
                    </a>
                  </li>
                ))}
                <li className="text-xs text-slate-500">{BUSINESS.supportHours}</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2">
              <SketchShield className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400" />
              {hi
                ? `भुगतान ${BUSINESS.paymentPartner} के सुरक्षित चेकआउट से होते हैं (UPI, कार्ड, नेटबैंकिंग)। हम आपके कार्ड का विवरण कभी सेव नहीं करते।`
                : `Payments are processed by ${BUSINESS.paymentPartner} (UPI, cards, netbanking). We never see or store your card details.`}
            </p>
            <p className="flex-shrink-0">
              &copy; {new Date().getFullYear()} {BUSINESS.legalName}.{' '}
              {hi ? 'सर्वाधिकार सुरक्षित।' : 'All rights reserved.'}
            </p>
          </div>

        </div>
      </footer>

      <PWAInstallPrompt />
    </div>
  );
};

export default Landing;
