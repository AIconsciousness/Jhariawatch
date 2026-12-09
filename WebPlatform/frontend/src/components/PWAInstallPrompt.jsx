import React, { useState, useEffect } from 'react';
import { SketchClose, SketchDownload } from './SketchIcons';
import { useLanguage } from '../context/LanguageContext';

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const { language } = useLanguage();

  useEffect(() => {
    // Check if already dismissed
    const dismissed = localStorage.getItem('pwa-install-dismissed');
    if (dismissed) return;

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return;
    }

    const handler = (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      // Show install prompt after 3 seconds
      setTimeout(() => {
        setShowPrompt(true);
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }

    // Clear the deferredPrompt
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl animate-slide-up rounded-2xl border border-white/12 bg-slate-950/95 p-3 text-white shadow-[0_24px_60px_-24px_rgba(2,6,23,0.9)] backdrop-blur-xl sm:inset-x-4 sm:bottom-5 sm:p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white">
          <img src="/logo.png" alt="JhariaWatch" className="h-9 w-9 rounded-lg" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">
            {language === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install the app'}
          </h3>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            {language === 'hi'
              ? 'बेहतर अनुभव के लिए JhariaWatch ऐप इंस्टॉल करें'
              : 'Install JhariaWatch for alerts on your phone'}
          </p>
        </div>
        <button
          onClick={handleInstallClick}
          className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          <SketchDownload className="h-4 w-4" />
          {language === 'hi' ? 'इंस्टॉल करें' : 'Install'}
        </button>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <SketchClose className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default PWAInstallPrompt;
