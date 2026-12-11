import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthShell from '../components/AuthShell';
import {
  SketchArrowLeft,
  SketchArrowRight,
  SketchEye,
  SketchEyeOff,
  SketchHazard,
  SketchLock,
  SketchMail,
  SketchPhone,
  SketchPin,
  SketchUser
} from '../components/SketchIcons';
import { isFirebaseConfigured } from '../config/firebase';

const Register = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { register, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const hi = language === 'hi';

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    addressDetails: {
      area: '',
      street: '',
      landmark: '',
      pincode: '',
      nearbyMiningSite: ''
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [firebaseAvailable, setFirebaseAvailable] = useState(false);

  useEffect(() => {
    // Check if Firebase is configured
    setFirebaseAvailable(isFirebaseConfigured());
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('address.')) {
      const field = name.split('.')[1];
      setFormData({
        ...formData,
        addressDetails: { ...formData.addressDetails, [field]: value }
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const jhariaAreas = [
    'Alkusa', 'Ena', 'Tisra', 'Bastacola', 'Bera-Dobari', 'CK-Siding',
    'Jeenagora', 'Jorapokhar', 'Kusunda', 'Lodna', 'Kuzama', 'Begariya More',
    'Jharia Town', 'Dhanbad', 'Other'
  ];

  const validateStep1 = () => {
    if (!formData.name.trim()) {
      setError(hi ? 'कृपया अपना नाम दर्ज करें' : 'Please enter your name');
      return false;
    }
    if (!formData.email.trim()) {
      setError(hi ? 'कृपया अपना ईमेल दर्ज करें' : 'Please enter your email');
      return false;
    }
    if (!formData.phone.trim()) {
      setError(hi ? 'कृपया अपना फोन नंबर दर्ज करें' : 'Please enter your phone number');
      return false;
    }
    if (formData.password.length < 6) {
      setError(hi ? 'पासवर्ड कम से कम 6 अक्षर का होना चाहिए' : 'Password must be at least 6 characters');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError(hi ? 'पासवर्ड मेल नहीं खाते' : 'Passwords do not match');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.addressDetails.area) {
      setError(hi ? 'कृपया क्षेत्र चुनें' : 'Please select an area');
      return false;
    }
    if (!formData.addressDetails.street.trim()) {
      setError(hi ? 'कृपया सड़क का नाम दर्ज करें' : 'Please enter street name');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    setError(null);
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setError(null);
    setStep(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!validateStep2()) {
      return;
    }

    setLoading(true);

    const result = await register({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      preferredLanguage: language,
      addressDetails: formData.addressDetails
    });

    if (result.success) {
      navigate('/dashboard');
    } else {
      let errorMessage = 'Registration failed';
      if (result.error) {
        if (typeof result.error === 'string') {
          errorMessage = result.error;
        } else if (result.error.message) {
          if (typeof result.error.message === 'string') {
            errorMessage = result.error.message;
          } else if (typeof result.error.message === 'object') {
            errorMessage = result.error.message[language] || result.error.message.en || result.error.message.hi || 'Registration failed';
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
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error?.message || 'Google sign in failed');
      }
    } catch (err) {
      setError(hi ? 'Google साइन इन विफल' : 'Google sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const stepTone = (value) =>
    step >= value
      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
      : 'bg-slate-100 text-slate-400 dark:bg-gray-800 dark:text-gray-500';

  const labelClass =
    'flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-gray-400';

  return (
    <AuthShell>
      <div className="jw-note p-6 sm:p-7">
        <span className="jw-stamp text-emerald-700 dark:text-emerald-400">
          <SketchPin className="h-3.5 w-3.5" />
          {hi ? 'नया खाता · मुफ़्त' : 'New account · free'}
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {step === 1
            ? (hi ? 'अपना खाता बनाएं' : 'Create your account')
            : (hi ? 'आप कहाँ रहते हैं?' : 'Where do you live?')}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-gray-400">
          {step === 1
            ? (hi
              ? 'झरिया ज़ोन का जोखिम, अलर्ट और रिपोर्ट देखने के लिए मुफ़्त खाता बनाएं — कार्ड की ज़रूरत नहीं।'
              : 'Create a free account to see your Jharia zone risk, alerts and reports — no card required.')
            : (hi
              ? 'इससे हम आपके सबसे नज़दीकी ज़ोन का जोखिम और अलर्ट भेज पाते हैं।'
              : 'This lets us show the risk for the zone closest to you and send the right alerts.')}
        </p>

        {/* pencil progress */}
        <div className="mt-5 flex items-center gap-3">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${stepTone(1)}`}>1</span>
          <span className={`h-px flex-1 transition-colors ${step >= 2 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-gray-700'}`} />
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${stepTone(2)}`}>2</span>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/60 dark:bg-red-950/40">
            <SketchHazard className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Step 1: Basic information */}
        {step === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); handleNext(); }} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reg-name" className={labelClass}>
                <SketchUser className="h-4 w-4" />
                {t('auth.name')}
              </label>
              <input
                id="reg-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder={hi ? 'आपका नाम' : 'Your name'}
                autoComplete="name"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-email" className={labelClass}>
                <SketchMail className="h-4 w-4" />
                {t('auth.email')}
              </label>
              <input
                id="reg-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder="example@email.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className={labelClass}>
                <SketchPhone className="h-4 w-4" />
                {t('auth.phone')} <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder="+91 9876543210"
                autoComplete="tel"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-password" className={labelClass}>
                <SketchLock className="h-4 w-4" />
                {t('auth.password')}
              </label>
              <div className="relative mt-2">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="jw-input pr-12"
                  placeholder="••••••••"
                  autoComplete="new-password"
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

            <div>
              <label htmlFor="reg-confirm" className={labelClass}>
                <SketchLock className="h-4 w-4" />
                {t('auth.confirmPassword')}
              </label>
              <input
                id="reg-confirm"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder="••••••••"
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
            >
              {hi ? 'आगे बढ़ें' : 'Continue'}
              <SketchArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Step 2: Address details */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reg-area" className={labelClass}>
                <SketchPin className="h-4 w-4" />
                {hi ? 'क्षेत्र/कॉलोनी (झरिया)' : 'Area / colony (Jharia)'} <span className="text-red-500">*</span>
              </label>
              <select
                id="reg-area"
                name="address.area"
                value={formData.addressDetails.area}
                onChange={handleChange}
                className="jw-input mt-2"
                required
              >
                <option value="">{hi ? 'क्षेत्र चुनें' : 'Select area'}</option>
                {jhariaAreas.map((area) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-street" className={labelClass}>
                <SketchPin className="h-4 w-4" />
                {hi ? 'गली/सड़क का नाम' : 'Street / road name'} <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-street"
                type="text"
                name="address.street"
                value={formData.addressDetails.street}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder={hi ? 'जैसे: मुख्य सड़क, स्टेशन रोड' : 'e.g., Main Road, Station Road'}
                required
              />
            </div>

            <div>
              <label htmlFor="reg-landmark" className={labelClass}>
                {hi ? 'निकटतम लैंडमार्क' : 'Nearest landmark'}
                <span className="text-[10px] font-medium normal-case tracking-normal text-slate-400">
                  ({hi ? 'वैकल्पिक' : 'optional'})
                </span>
              </label>
              <input
                id="reg-landmark"
                type="text"
                name="address.landmark"
                value={formData.addressDetails.landmark}
                onChange={handleChange}
                className="jw-input mt-2"
                placeholder={hi ? 'जैसे: BCCL अस्पताल के पास' : 'e.g., near BCCL Hospital'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-pincode" className={labelClass}>
                  {hi ? 'पिनकोड' : 'Pincode'}
                </label>
                <input
                  id="reg-pincode"
                  type="text"
                  name="address.pincode"
                  value={formData.addressDetails.pincode}
                  onChange={handleChange}
                  className="jw-input mt-2"
                  placeholder="826001"
                  inputMode="numeric"
                  maxLength="6"
                  pattern="[0-9]{6}"
                />
              </div>
              <div>
                <label htmlFor="reg-mine" className={labelClass}>
                  {hi ? 'निकटतम खदान' : 'Nearby mine'}
                </label>
                <input
                  id="reg-mine"
                  type="text"
                  name="address.nearbyMiningSite"
                  value={formData.addressDetails.nearbyMiningSite}
                  onChange={handleChange}
                  className="jw-input mt-2"
                  placeholder={hi ? 'जैसे: एना कोलियरी' : 'e.g., Ena Colliery'}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <SketchArrowLeft className="h-4 w-4" />
                {hi ? 'पीछे' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-gray-200"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('auth.register')
                )}
              </button>
            </div>
          </form>
        )}


        {firebaseAvailable && step === 1 && (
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
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {hi ? 'Google के साथ साइन इन करें' : 'Sign in with Google'}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-gray-400">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
            {t('auth.login')}
          </Link>
        </p>
      </div>

      <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[11px] text-slate-500 dark:text-gray-500">
        <Link to="/pricing" className="hover:underline">
          {hi ? 'प्लान और कीमत' : 'Plans & pricing'}
        </Link>
        <span>·</span>
        <Link to="/terms-of-service" className="hover:underline">
          {hi ? 'सेवा की शर्तें' : 'Terms of Service'}
        </Link>
        <span>·</span>
        <Link to="/" className="hover:underline">
          {hi ? 'होम पर लौटें' : 'Back to homepage'}
        </Link>
      </p>
    </AuthShell>
  );
};

export default Register;

