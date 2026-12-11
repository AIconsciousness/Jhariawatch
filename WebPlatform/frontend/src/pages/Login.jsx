import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthShell from '../components/AuthShell';
import {
  SketchArrowRight,
  SketchEye,
  SketchEyeOff,
  SketchHazard,
  SketchLock,
  SketchMail,
  SketchShield
} from '../components/SketchIcons';
import { isFirebaseConfigured } from '../config/firebase';
import { BUSINESS } from '../config/business';

const Login = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { login, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hi = language === 'hi';

  // Where to land after a successful sign-in (e.g. /pro?redirect=/pro).
  // Only same-app paths are accepted so the query string cannot be used as an open redirect.
  const requestedRedirect = searchParams.get('redirect') || '';
  const redirectTo = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//')
    ? requestedRedirect
    : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [firebaseAvailable, setFirebaseAvailable] = useState(false);

  useEffect(() => {
    setFirebaseAvailable(isFirebaseConfigured());
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await login(email, password);

    if (result.success) {
      navigate(redirectTo, { replace: true });
    } else {
      // Handle error message extraction properly
      let errorMessage = 'Login failed';
      if (result.error) {
        if (typeof result.error === 'string') {
          errorMessage = result.error;
        } else if (result.error.message) {
          if (typeof result.error.message === 'string') {
            errorMessage = result.error.message;
          } else if (typeof result.error.message === 'object') {
            errorMessage = result.error.message[language] || result.error.message.en || result.error.message.hi || 'Login failed';
          }
        } else if (result.error.en || result.error.hi) {
          errorMessage = result.error[language] || result.error.en || result.error.hi;
        }
      }
      setError(errorMessage);
    }

    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);

    const result = await signInWithGoogle();

    if (result.success) {
      navigate(redirectTo, { replace: true });
    } else {
      let errorMessage = 'Google Sign-in failed';
      if (result.error) {
        if (typeof result.error === 'string') {
          errorMessage = result.error;
        } else if (result.error.message) {
          if (typeof result.error.message === 'string') {
            errorMessage = result.error.message;
          } else if (typeof result.error.message === 'object') {
            errorMessage = result.error.message[language] || result.error.message.en || result.error.message.hi || 'Google Sign-in failed';
          }
        } else if (result.error.en || result.error.hi) {
          errorMessage = result.error[language] || result.error.en || result.error.hi;
        }
      }
      setError(errorMessage);
    }

    setLoading(false);
  };

  return (
    <AuthShell>
      <div className="jw-note p-6 sm:p-7">
        <span className="jw-stamp text-emerald-700 dark:text-emerald-400">
          <SketchLock className="h-3.5 w-3.5" />
          {hi ? 'खाता लॉगिन' : 'Account login'}
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-gray-400">
          {hi
            ? 'अपने ज़ोन का जोखिम, अलर्ट और नुकसान रिपोर्ट देखने के लिए साइन इन करें।'
            : 'Sign in to see your zone risk, alerts and damage reports.'}
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/60 dark:bg-red-950/40">
            <SketchHazard className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400"
            >
              <SketchMail className="h-4 w-4" />
              {t('auth.email')}
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="jw-input mt-2"
              placeholder="example@email.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400"
              >
                <SketchLock className="h-4 w-4" />
                {t('auth.password')}
              </label>
              <Link
                to="/contact"
                className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {hi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
              </Link>
            </div>
            <div className="relative mt-2">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="jw-input pr-12"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              >
                {showPassword ? <SketchEyeOff className="h-5 w-5" /> : <SketchEye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {t('common.loading')}
              </>
            ) : (
              <>
                {t('auth.login')}
                <SketchArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>


        {firebaseAvailable && (
          <>
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-gray-700" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:bg-gray-950 dark:text-gray-500">
                  {hi ? 'या' : 'or'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {hi ? 'Google के साथ साइन इन करें' : 'Sign in with Google'}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-gray-400">
          {t('auth.noAccount')}{' '}
          <Link
            to="/register"
            className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {t('auth.register')}
          </Link>
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <SketchShield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          {hi ? 'Razorpay सुरक्षित चेकआउट' : `${BUSINESS.paymentPartner} secure checkout`}
        </span>
        <span>·</span>
        <Link to="/pricing" className="hover:underline">
          {hi ? 'प्लान और कीमत' : 'Plans & pricing'}
        </Link>
        <span>·</span>
        <Link to="/" className="hover:underline">
          {hi ? 'होम पर लौटें' : 'Back to homepage'}
        </Link>
      </div>
    </AuthShell>
  );
};

export default Login;

