import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext';
import { MapPin, Satellite, AlertTriangle, Shield, TrendingDown, Users, Phone, Menu, X, ChevronRight, BookOpen } from 'lucide-react';
import LanguageToggle from '../components/LanguageToggle';
import DarkModeToggle from '../components/DarkModeToggle';
import AnimatedCounter from '../components/AnimatedCounter';
import PWAInstallPrompt from '../components/PWAInstallPrompt';
import { BUSINESS, allPhones, supportMailto, telHref } from '../config/business';

const Landing = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const features = [
    {
      icon: Satellite,
      title: language === 'hi' ? 'PS-InSAR तकनीक' : 'PS-InSAR Technology',
      description: language === 'hi'
        ? 'सैटेलाइट डेटा का उपयोग करके सटीक भूमि धंसाव की निगरानी'
        : 'Accurate land subsidence monitoring using satellite data'
    },
    {
      icon: AlertTriangle,
      title: language === 'hi' ? 'वास्तविक समय चेतावनी' : 'Real-time Alerts',
      description: language === 'hi'
        ? 'आपके क्षेत्र में जोखिम बढ़ने पर तुरंत सूचनाएं'
        : 'Instant notifications when risk increases in your area'
    },
    {
      icon: MapPin,
      title: language === 'hi' ? 'जोखिम मानचित्र' : 'Risk Maps',
      description: language === 'hi'
        ? 'झरिया के सभी क्षेत्रों के लिए विस्तृत जोखिम मानचित्र'
        : 'Detailed risk maps for all areas of Jharia'
    },
    {
      icon: Shield,
      title: language === 'hi' ? 'सुरक्षा सलाह' : 'Safety Guidelines',
      description: language === 'hi'
        ? 'आपातकालीन स्थिति में क्या करें की पूरी जानकारी'
        : 'Complete information on what to do in emergencies'
    }
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors">
      {/* Navbar - Sky Blue Theme */}
      <nav className="fixed top-0 left-0 right-0 bg-sky-50/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-sm z-50 border-b border-sky-100 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="JhariaWatch" className="w-10 h-10 rounded-lg" />
              <span className="text-xl font-bold text-sky-700 dark:text-sky-300">JhariaWatch</span>
            </div>

            <div className="hidden md:flex items-center gap-4">
              <a href="#features" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium">
                {language === 'hi' ? 'सुविधाएं' : 'Features'}
              </a>
              <a href="#about" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium">
                {language === 'hi' ? 'परिचय' : 'About'}
              </a>
              <a href="#technology" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium">
                {language === 'hi' ? 'तकनीक' : 'Technology'}
              </a>
              <a href="#blog" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium">
                {language === 'hi' ? 'ब्लॉग' : 'Blog'}
              </a>
              <a href="#community" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium">
                {language === 'hi' ? 'समुदाय' : 'Community'}
              </a>
              <LanguageToggle className="text-sky-700 dark:text-sky-300" />
              <DarkModeToggle />
              <Link
                to="/pricing"
                className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium"
              >
                {language === 'hi' ? 'प्राइसिंग' : 'Pricing'}
              </Link>
              <Link
                to="/login"
                className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 transition font-medium"
              >
                {language === 'hi' ? 'लॉगिन' : 'Login'}
              </Link>
              <Link
                to="/register"
                className="bg-gradient-to-r from-sky-500 to-blue-600 text-white px-6 py-2 rounded-lg hover:shadow-lg transition font-medium"
              >
                {language === 'hi' ? 'रजिस्टर करें' : 'Get Started'}
              </Link>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <DarkModeToggle />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-sky-700 dark:text-sky-300"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-sky-200 dark:border-gray-700">
              <div className="flex flex-col gap-4">
                <a href="#features" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'सुविधाएं' : 'Features'}
                </a>
                <a href="#about" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'परिचय' : 'About'}
                </a>
                <a href="#technology" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'तकनीक' : 'Technology'}
                </a>
                <a href="#blog" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'ब्लॉग' : 'Blog'}
                </a>
                <a href="#community" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'समुदाय' : 'Community'}
                </a>
                <Link to="/pricing" className="text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100" onClick={() => setMobileMenuOpen(false)}>
                  {language === 'hi' ? 'प्राइसिंग और प्लान' : 'Pricing & plans'}
                </Link>
                <div className="flex items-center gap-2 pt-2 border-t border-sky-200 dark:border-gray-700">
                  <LanguageToggle className="text-sky-700 dark:text-sky-300" />
                </div>
                <div className="flex gap-3">
                  <Link to="/login" className="flex-1 text-center border border-sky-300 dark:border-gray-600 text-sky-700 dark:text-sky-300 px-4 py-2 rounded-lg hover:bg-sky-50 dark:hover:bg-gray-700 transition" onClick={() => setMobileMenuOpen(false)}>
                    {language === 'hi' ? 'लॉगिन' : 'Login'}
                  </Link>
                  <Link to="/register" className="flex-1 text-center bg-gradient-to-r from-sky-500 to-blue-600 text-white px-4 py-2 rounded-lg hover:shadow-lg transition" onClick={() => setMobileMenuOpen(false)}>
                    {language === 'hi' ? 'रजिस्टर करें' : 'Register'}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(/images/hero-bg.jpg)',
            filter: 'brightness(0.7)'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-900/40 to-blue-900/40 dark:from-gray-900/60 dark:to-gray-800/60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
          <div className="text-center text-white">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 animate-fade-in">
              {language === 'hi'
                ? 'झरिया में कोयला खदान धंसाव की निगरानी'
                : 'Monitoring Coal Mine Subsidence in Jharia'}
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl mb-8 text-gray-200 max-w-3xl mx-auto animate-fade-in-delay">
              {language === 'hi'
                ? 'उन्नत सैटेलाइट तकनीक से अपने घर और परिवार की सुरक्षा सुनिश्चित करें'
                : 'Protect your home and family with advanced satellite technology'}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-delay-2">
              <Link
                to="/register"
                className="bg-white text-sky-600 px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-2xl transition inline-flex items-center justify-center gap-2 transform hover:scale-105"
              >
                {language === 'hi' ? 'अभी शुरू करें' : 'Get Started Now'}
                <ChevronRight className="w-5 h-5" />
              </Link>
              <a
                href="#about"
                className="bg-white/10 backdrop-blur-sm border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white/20 transition inline-flex items-center justify-center"
              >
                {language === 'hi' ? 'और जानें' : 'Learn More'}
              </a>
            </div>
          </div>
        </div>


      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {language === 'hi' ? 'प्रमुख सुविधाएं' : 'Key Features'}
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              {language === 'hi'
                ? 'आधुनिक तकनीक से आपकी सुरक्षा सुनिश्चित करने के लिए'
                : 'Modern technology to ensure your safety'}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white dark:bg-gray-700 p-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 group transform hover:-translate-y-2 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-14 h-14 bg-gradient-to-br from-sky-500 to-blue-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About/Problem Section */}
      <section id="about" className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <img
                src="/images/coalfield.jpg"
                alt="Jharia Coalfield"
                className="rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-6">
                {language === 'hi' ? 'झरिया कोयला क्षेत्र की चुनौती' : 'The Jharia Coalfield Challenge'}
              </h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                {language === 'hi'
                  ? 'झरिया भारत का सबसे बड़ा कोकिंग कोल क्षेत्र है, लेकिन दशकों से भूमिगत आग और खदान धंसाव से हजारों लोगों की जान और संपत्ति खतरे में है।'
                  : "Jharia is India's largest coking coal field, but decades of underground fires and mine subsidence have put thousands of lives and properties at risk."}
              </p>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                {language === 'hi'
                  ? 'JhariaWatch उन्नत सैटेलाइट तकनीक का उपयोग करके भूमि धंसाव की निगरानी करता है और समय पर चेतावनी प्रदान करता है।'
                  : 'JhariaWatch uses advanced satellite technology to monitor land subsidence and provide timely warnings.'}
              </p>
              <div className="flex items-center gap-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border-l-4 border-red-500">
                <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400 flex-shrink-0" />
                <p className="text-red-800 dark:text-red-200 font-medium">
                  {language === 'hi'
                    ? '450+ वर्ग किलोमीटर क्षेत्र जोखिम में • 10 लाख+ प्रभावित लोग'
                    : '450+ sq km area at risk • 1M+ people affected'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technology Section */}
      <section id="technology" className="py-20 bg-[#0d0f14] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="mb-14 border-b border-white/10 pb-10">
            <p className="text-[11px] font-mono text-stone-500 uppercase tracking-[0.18em] mb-3">
              {language === 'hi' ? 'उपग्रह विश्लेषण पद्धति' : 'Satellite Monitoring Methodology'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight mb-4">
              {language === 'hi' ? 'जमीन की हलचल हम कैसे मापते हैं' : 'How Ground Subsidence is Measured'}
            </h2>
            <p className="text-stone-400 text-base leading-relaxed max-w-2xl">
              {language === 'hi'
                ? 'JhariyaWatch ESA ke Sentinel-1 SAR satellite se data process karta hai via Google Earth Engine. Neeche current methodology aur planned precision upgrade ka transparent vivaran hai.'
                : "JhariyaWatch processes radar data from ESA's Sentinel-1 satellite via Google Earth Engine. Below is a transparent account of the current methodology and the planned precision upgrade."}
            </p>
          </div>

          <div className="mb-12">
            <div className="flex items-baseline gap-5 mb-5">
              <span className="text-[11px] font-mono text-stone-600 select-none">01</span>
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {language === 'hi' ? 'बैकस्कैटर एम्पलीट्यूड विश्लेषण' : 'Backscatter Amplitude Analysis'}
                </h3>
                <p className="text-[11px] font-mono text-stone-500 mt-1">
                  Sentinel-1 GRD &middot; C-Band 5.6 GHz &middot; VV/VH &middot; 6-day revisit &middot; ±3-5 mm/yr
                  <span className="text-stone-300 ml-2">{language === 'hi' ? '— अभी सक्रिय' : '— Currently active'}</span>
                </p>
              </div>
            </div>
            <p className="text-stone-300 text-sm leading-relaxed ml-9 mb-5">
              {language === 'hi'
                ? 'Sentinel-1 har 6 din mein Jharia ke upar se C-band microwave daalen jameen par bhejta hai aur reflected signal ki shakti — backscatter amplitude — record karta hai. Jab coal mine ke upar ki zameen dhansati hai, surface ki banavat aur dielectric properties badlati hain, jisse amplitude mein measurable parivartan aata hai. 32+ time-series scenes par per-pixel linear regression se dhansav dar mm/varsh mein nikali jati hai.'
                : 'Every 6 days, Sentinel-1 passes over Jharia transmitting C-band microwave pulses. The reflected portion is recorded as the backscatter amplitude. When ground above a coal seam subsides, surface roughness and dielectric properties shift — producing a measurable amplitude change. Per-pixel linear regression across 32+ time-series scenes on Google Earth Engine yields a subsidence rate in mm/year per location.'}
            </p>
            <div className="ml-9 border-l border-white/10 pl-5 mb-5">
              <p className="text-[10px] font-mono text-stone-600 uppercase tracking-widest mb-3">
                {language === 'hi' ? 'प्रक्रिया पाइपलाइन' : 'Processing pipeline'}
              </p>
              {['Sentinel-1 GRD acquisition → Google Earth Engine import',
                'VV/VH multi-temporal stack → Lee speckle filter',
                'Per-pixel linear regression → subsidence rate (mm/yr)',
                'Rate raster → risk zone classification → backend API'
              ].map((s, i) => (
                <div key={i} className="flex items-start gap-3 mb-2">
                  <span className="font-mono text-[10px] text-stone-700 flex-shrink-0 mt-0.5">{String(i+1).padStart(2,'0')}.</span>
                  <span className="text-stone-400 text-xs">{s}</span>
                </div>
              ))}
            </div>
            <p className="ml-9 text-[11px] text-stone-600 leading-relaxed">
              <span className="text-stone-500">{language === 'hi' ? 'सीमा — ' : 'Limitation — '}</span>
              {language === 'hi'
                ? 'Yah apratyaksh maap hai. Amplitude parivartan, surface deformation ka proxy hai — direct displacement nahi. Uncertainty lagbhag ±5 mm hai. Zone-level risk mapping ke liye upayukt hai.'
                : 'Amplitude change is a proxy for deformation, not direct displacement. Uncertainty is approximately ±5 mm. Suitable for zone-level risk mapping, not building-level precision.'}
            </p>
          </div>

          <div className="border-t border-white/10 mb-12" />

          <div className="mb-14">
            <div className="flex items-baseline gap-5 mb-5">
              <span className="text-[11px] font-mono text-stone-600 select-none">02</span>
              <div>
                <h3 className="text-xl font-semibold text-white">PS-InSAR Interferometry</h3>
                <p className="text-[11px] font-mono text-stone-500 mt-1">
                  Sentinel-1 SLC &middot; Phase analysis &middot; 20-30 scenes min. &middot; &lt;1 mm/yr
                  <span className="text-stone-400 ml-2">{language === 'hi' ? '— विकास में' : '— In development'}</span>
                </p>
              </div>
            </div>
            <p className="text-stone-300 text-sm leading-relaxed ml-9 mb-5">
              {language === 'hi'
                ? 'PS-InSAR, amplitude ki bajay radar signal ke phase ka upyog karta hai. Do SAR acquisitions ke beech ka interferometric phase seedha line-of-sight displacement encode karta hai. Persistent Scatterers — imaartein, khambe, chattanein — wo bindu hain jinka phase varshon tak coherent rehta hai. Thousands aise binduon ko track karke sub-millimetre displacement time-series nikala jata hai.'
                : 'PS-InSAR uses the phase of the complex SAR signal, not amplitude. The interferometric phase between two acquisitions directly encodes the line-of-sight displacement of the surface. Persistent Scatterers — building facades, pylons, exposed rock — maintain phase coherence over years. Tracking thousands of these points yields sub-millimetre displacement time-series at each PS location, far exceeding amplitude-based precision.'}
            </p>
            <div className="ml-9 border-l border-white/10 pl-5 mb-5">
              <p className="text-[10px] font-mono text-stone-600 uppercase tracking-widest mb-3">
                {language === 'hi' ? 'प्रक्रिया पाइपलाइन' : 'Processing pipeline'}
              </p>
              {['SLC stack (20+ scenes) → precise coregistration to single master',
                'Amplitude dispersion index → Persistent Scatterer (PS) candidate selection',
                'Differential interferograms for all pairs → SNAPHU phase unwrapping',
                'Atmospheric Phase Screen (APS) removal → final mm/yr displacement velocity map'
              ].map((s, i) => (
                <div key={i} className="flex items-start gap-3 mb-2">
                  <span className="font-mono text-[10px] text-stone-700 flex-shrink-0 mt-0.5">{String(i+1).padStart(2,'0')}.</span>
                  <span className="text-stone-400 text-xs">{s}</span>
                </div>
              ))}
            </div>
            <p className="ml-9 text-[11px] text-stone-600 leading-relaxed">
              <span className="text-stone-500">{language === 'hi' ? 'क्यों जरूरी — ' : 'Why this matters — '}</span>
              {language === 'hi'
                ? 'Backscatter zone-level jokhim pahchan ke liye kaafi hai. PS-InSAR pratyek imarat ke star par displacement map taiyar karega — jisse prabhavit parivaron ki sateek pahchan aur nikaasi sambhav hogi.'
                : 'Backscatter is sufficient for zone-level risk identification. PS-InSAR will produce displacement maps at individual building resolution — enabling precise targeting of at-risk households and evidence-based evacuation planning.'}
            </p>
          </div>

          <div className="border border-white/10 rounded-lg overflow-hidden">
            <div className="bg-white/5 px-6 py-3 border-b border-white/10">
              <p className="text-[10px] font-mono text-stone-500 uppercase tracking-widest">
                {language === 'hi' ? 'तुलनात्मक सारांश' : 'Method Comparison'}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left px-6 py-3 font-mono text-[10px] text-stone-600 uppercase tracking-wider w-1/3">{language === 'hi' ? 'मापदंड' : 'Parameter'}</th>
                    <th className="text-left px-5 py-3 font-mono text-[10px] text-stone-500 uppercase tracking-wider">{language === 'hi' ? 'बैकस्कैटर (चालू)' : 'Backscatter (Active)'}</th>
                    <th className="text-left px-5 py-3 font-mono text-[10px] text-stone-500 uppercase tracking-wider">PS-InSAR ({language === 'hi' ? 'योजनाबद्ध' : 'Planned'})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {[
                    [language === 'hi' ? 'माप का आधार' : 'Measurement basis', 'Amplitude (reflected intensity)', 'Phase (wave shift)'],
                    [language === 'hi' ? 'सटीकता' : 'Accuracy', '±3-5 mm/yr', '<1 mm/yr'],
                    [language === 'hi' ? 'स्थानिक विभेदन' : 'Spatial detail', 'Zone-level (10 m pixel)', 'Point-level (individual PS)'],
                    [language === 'hi' ? 'आवश्यक डेटा' : 'Required data', 'Sentinel-1 GRD', 'Sentinel-1 SLC (complex)'],
                    [language === 'hi' ? 'न्यूनतम scenes' : 'Min. scenes', '6-10', '20-30'],
                    [language === 'hi' ? 'स्थिति' : 'Status', 'Live', 'Development roadmap'],
                  ].map(([p, b, ps], i) => (
                    <tr key={i}>
                      <td className="px-6 py-3 text-stone-600 font-mono text-[10px]">{p}</td>
                      <td className="px-5 py-3 text-stone-300 text-xs">{b}</td>
                      <td className="px-5 py-3 text-stone-300 text-xs">{ps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </section>


      {/* Blog Section */}
      <section id="blog" className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-sky-100 dark:bg-sky-900 rounded-full mb-4">
              <BookOpen className="w-8 h-8 text-sky-600 dark:text-sky-400" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {language === 'hi' ? 'ब्लॉग और समाचार' : 'Blog & News'}
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              {language === 'hi'
                ? 'झरिया में धंसाव, सुरक्षा और नवीनतम अपडेट के बारे में जानें'
                : 'Stay informed about subsidence, safety, and latest updates in Jharia'}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="bg-white dark:bg-gray-700 rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="h-48 bg-gradient-to-br from-sky-400 to-blue-500"></div>
                <div className="p-6">
                  <div className="text-xs text-sky-600 dark:text-sky-400 mb-2">Coming Soon</div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {language === 'hi' ? 'ब्लॉग पोस्ट शीर्षक' : 'Blog Post Title'}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    {language === 'hi' 
                      ? 'यहाँ जल्द ही उपयोगी ब्लॉग पोस्ट और समाचार आएंगे...'
                      : 'Useful blog posts and news coming soon...'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Subsidence Impact Section */}
      <section className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <img
                src="/images/subsidence.jpg"
                alt="Subsidence Impact"
                className="rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-6">
                {language === 'hi' ? 'भूमि धंसाव का प्रभाव' : 'Impact of Land Subsidence'}
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition">
                  <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">
                      {language === 'hi' ? 'संरचनात्मक क्षति' : 'Structural Damage'}
                    </h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      {language === 'hi'
                        ? 'घरों और इमारतों में दरारें, झुकाव और गिरने का खतरा'
                        : 'Cracks, tilting, and collapse risk for homes and buildings'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition">
                  <Users className="w-6 h-6 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">
                      {language === 'hi' ? 'सामाजिक प्रभाव' : 'Social Impact'}
                    </h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      {language === 'hi'
                        ? 'परिवारों का विस्थापन और आजीविका पर प्रभाव'
                        : 'Displacement of families and impact on livelihoods'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition">
                  <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">
                      {language === 'hi' ? 'पर्यावरणीय खतरे' : 'Environmental Hazards'}
                    </h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      {language === 'hi'
                        ? 'भूमिगत आग, प्रदूषण और जल स्रोतों को नुकसान'
                        : 'Underground fires, pollution, and damage to water sources'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section id="community" className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {language === 'hi' ? 'समुदाय के साथ मिलकर' : 'Together with the Community'}
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {language === 'hi'
                ? 'हम झरिया के लोगों को सशक्त बनाने और सुरक्षित भविष्य बनाने के लिए प्रतिबद्ध हैं'
                : 'We are committed to empowering the people of Jharia and building a safer future'}
            </p>
          </div>
          <div className="relative">
            <img
              src="/images/community.jpg"
              alt="Community"
              className="w-full h-96 object-cover rounded-2xl shadow-2xl"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent rounded-2xl flex items-end">
              <div className="p-8 text-white">
                <h3 className="text-2xl font-bold mb-2">
                  {language === 'hi' ? '00 परिवार सुरक्षित' : '00+ Families Protected'}
                </h3>
                <p className="text-gray-200">
                  {language === 'hi'
                    ? 'JhariaWatch ने हजारों लोगों को समय पर चेतावनी प्रदान करके बचाया है'
                    : 'JhariaWatch has saved thousands by providing timely warnings'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-sky-600 to-blue-600 dark:from-sky-700 dark:to-blue-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6">
            {language === 'hi' ? 'आज ही सुरक्षा शुरू करें' : 'Start Protecting Today'}
          </h2>
          <p className="text-lg sm:text-xl mb-8 text-white/90">
            {language === 'hi'
              ? 'अपने और अपने परिवार की सुरक्षा के लिए अभी JhariaWatch से जुड़ें'
              : 'Join JhariaWatch now to protect yourself and your family'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="bg-white text-sky-600 px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-2xl transition inline-flex items-center justify-center gap-2 transform hover:scale-105"
            >
              {language === 'hi' ? 'मुफ्त में रजिस्टर करें' : 'Register for Free'}
              <ChevronRight className="w-5 h-5" />
            </Link>
            <Link
              to="/pricing"
              className="bg-white/10 backdrop-blur-sm border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white/20 transition inline-flex items-center justify-center gap-2"
            >
              {language === 'hi' ? 'प्राइसिंग देखें' : 'View pricing'}
              <ChevronRight className="w-5 h-5" />
            </Link>
            <a
              href={telHref(allPhones()[0])}
              className="bg-white/10 backdrop-blur-sm border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white/20 transition inline-flex items-center justify-center gap-2"
            >
              <Phone className="w-5 h-5" />
              {language === 'hi' ? `हेल्पलाइन: ${allPhones()[0]}` : `Helpline: ${allPhones()[0]}`}
            </a>
          </div>
        </div>
      </section>

      {/* Footer - Improved Layout */}
      <footer className="bg-gray-900 dark:bg-black text-white py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop: Horizontal Layout */}
          <div className="hidden md:grid grid-cols-5 gap-8 mb-8">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <img src="/logo.png" alt="JhariaWatch" className="w-10 h-10 rounded-lg" />
                <span className="text-xl font-bold">JhariaWatch</span>
              </div>
              <p className="text-sm text-gray-400">
                {language === 'hi'
                  ? 'झरिया में सुरक्षा और निगरानी के लिए आपका विश्वसनीय साथी'
                  : 'Your trusted partner for safety and monitoring in Jharia'}
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">{language === 'hi' ? 'त्वरित लिंक' : 'Quick Links'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#features" className="hover:text-white transition">{language === 'hi' ? 'सुविधाएं' : 'Features'}</a></li>
                <li><a href="#about" className="hover:text-white transition">{language === 'hi' ? 'परिचय' : 'About'}</a></li>
                <li><a href="#technology" className="hover:text-white transition">{language === 'hi' ? 'तकनीक' : 'Technology'}</a></li>
                <li><a href="#blog" className="hover:text-white transition">{language === 'hi' ? 'ब्लॉग' : 'Blog'}</a></li>
                <li><Link to="/pricing" className="hover:text-white transition">{language === 'hi' ? 'प्राइसिंग / प्लान' : 'Pricing & plans'}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">{language === 'hi' ? 'सहायता' : 'Support'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link to="/login" className="hover:text-white transition">{language === 'hi' ? 'लॉगिन' : 'Login'}</Link></li>
                <li><Link to="/register" className="hover:text-white transition">{language === 'hi' ? 'रजिस्टर' : 'Register'}</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">{language === 'hi' ? 'संपर्क करें' : 'Contact Us'}</Link></li>
                <li><Link to="/refund-policy" className="hover:text-white transition">{language === 'hi' ? 'रिफंड और रद्दीकरण' : 'Refund & Cancellation'}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">{language === 'hi' ? 'कानूनी & आपातकालीन' : 'Legal & Emergency'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link to="/privacy-policy" className="hover:text-white transition">{language === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link></li>
                <li><Link to="/terms-of-service" className="hover:text-white transition">{language === 'hi' ? 'सेवा की शर्तें' : 'Terms of Service'}</Link></li>
                <li><Link to="/cookie-policy" className="hover:text-white transition">{language === 'hi' ? 'कुकी नीति' : 'Cookie Policy'}</Link></li>
                <li><Link to="/refund-policy" className="hover:text-white transition">{language === 'hi' ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}</Link></li>
                <li className="pt-2 border-t border-gray-800 space-y-2">
                  {allPhones().map((number) => (
                    <a
                      key={number}
                      href={telHref(number)}
                      className="flex items-center gap-2 hover:text-white transition"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{number}</span>
                    </a>
                  ))}
                  <a
                    href={supportMailto('JhariaWatch support')}
                    className="flex items-center gap-2 hover:text-white transition break-all"
                  >
                    {BUSINESS.supportEmail}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Mobile: Vertical Layout */}
          <div className="md:hidden space-y-6 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src="/logo.png" alt="JhariaWatch" className="w-10 h-10 rounded-lg" />
                <span className="text-xl font-bold">JhariaWatch</span>
              </div>
              <p className="text-sm text-gray-400">
                {language === 'hi'
                  ? 'झरिया में सुरक्षा और निगरानी के लिए आपका विश्वसनीय साथी'
                  : 'Your trusted partner for safety and monitoring in Jharia'}
              </p>
            </div>
            
            {/* Quick Links & Support - Horizontal */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="font-bold mb-3 text-sm">{language === 'hi' ? 'त्वरित लिंक' : 'Quick Links'}</h4>
                <ul className="space-y-2 text-xs text-gray-400">
                  <li><a href="#features" className="hover:text-white transition">{language === 'hi' ? 'सुविधाएं' : 'Features'}</a></li>
                  <li><a href="#about" className="hover:text-white transition">{language === 'hi' ? 'परिचय' : 'About'}</a></li>
                  <li><a href="#technology" className="hover:text-white transition">{language === 'hi' ? 'तकनीक' : 'Technology'}</a></li>
                  <li><a href="#blog" className="hover:text-white transition">{language === 'hi' ? 'ब्लॉग' : 'Blog'}</a></li>
                  <li><Link to="/pricing" className="hover:text-white transition">{language === 'hi' ? 'प्राइसिंग / प्लान' : 'Pricing & plans'}</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-3 text-sm">{language === 'hi' ? 'सहायता' : 'Support'}</h4>
                <ul className="space-y-2 text-xs text-gray-400">
                  <li><Link to="/login" className="hover:text-white transition">{language === 'hi' ? 'लॉगिन' : 'Login'}</Link></li>
                  <li><Link to="/register" className="hover:text-white transition">{language === 'hi' ? 'रजिस्टर' : 'Register'}</Link></li>
                  <li><Link to="/contact" className="hover:text-white transition">{language === 'hi' ? 'संपर्क करें' : 'Contact Us'}</Link></li>
                  <li><Link to="/refund-policy" className="hover:text-white transition">{language === 'hi' ? 'रिफंड और रद्दीकरण' : 'Refund & Cancellation'}</Link></li>
                </ul>
              </div>
            </div>

            {/* Legal & Emergency - Horizontal */}
            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-gray-800">
              <div>
                <h4 className="font-bold mb-3 text-sm">{language === 'hi' ? 'कानूनी' : 'Legal'}</h4>
                <ul className="space-y-2 text-xs text-gray-400">
                  <li><Link to="/privacy-policy" className="hover:text-white transition">{language === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link></li>
                  <li><Link to="/terms-of-service" className="hover:text-white transition">{language === 'hi' ? 'सेवा की शर्तें' : 'Terms of Service'}</Link></li>
                  <li><Link to="/cookie-policy" className="hover:text-white transition">{language === 'hi' ? 'कुकी नीति' : 'Cookie Policy'}</Link></li>
                  <li><Link to="/refund-policy" className="hover:text-white transition">{language === 'hi' ? 'रिफंड और रद्दीकरण नीति' : 'Refund & Cancellation Policy'}</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-3 text-sm">{language === 'hi' ? 'आपातकालीन' : 'Emergency'}</h4>
                <div className="space-y-2 text-xs text-gray-400">
                  {allPhones().map((number) => (
                    <a
                      key={number}
                      href={telHref(number)}
                      className="flex items-center gap-2 hover:text-white transition"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{number}</span>
                    </a>
                  ))}
                  <a
                    href={supportMailto('JhariaWatch support')}
                    className="flex items-center gap-2 hover:text-white transition break-all"
                  >
                    {BUSINESS.supportEmail}
                  </a>
                  <p className="text-xs">
                    {language === 'hi' ? 'सोम–शनि, 10:00–18:00 IST' : 'Mon–Sat, 10:00–18:00 IST'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-6 md:pt-8 text-center text-sm text-gray-400">
            <p>&copy; 2024 JhariaWatch. {language === 'hi' ? 'सर्वाधिकार सुरक्षित।' : 'All rights reserved.'}</p>
          </div>
        </div>
      </footer>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  );
};

export default Landing;
