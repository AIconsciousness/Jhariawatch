import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { firebaseConfig, isFirebaseConfigured } from './config/firebase';
import './i18n';
import './index.css';

// Apply the saved theme before the first paint. index.html ships with the
// `dark` class so the app never flashes a light frame, and the toggle writes
// its choice to localStorage - mirroring it here keeps every public page
// (pricing, contact, news, refund policy) in sync with the landing page.
try {
  if (localStorage.getItem('darkMode') === 'false') {
    document.documentElement.classList.remove('dark');
  } else {
    document.documentElement.classList.add('dark');
  }
} catch (error) {
  // Storage can be blocked (private mode / strict settings) - keep the default.
}

// Register Service Worker for PWA and FCM
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ SW registered:', registration);

      // Pass Firebase config to service worker for FCM
      if (isFirebaseConfigured() && registration.active) {
        registration.active.postMessage({
          type: 'FIREBASE_CONFIG',
          config: firebaseConfig
        });
      }
    } catch (error) {
      console.log('❌ SW registration failed:', error);
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);
