import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import RiskMap from '../components/RiskMap';
import RiskBadge from '../components/RiskBadge';
import { alertAPI, riskAPI } from '../services/api';
import { getLocationRiskAssessment } from '../services/googleEarthEngine';
import { allPhones, telHref } from '../config/business';
import {
  Activity,
  ArrowRight,
  Bell,
  Camera,
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  Satellite,
  Shield,
  Siren,
  Target
} from 'lucide-react';

const JHARIA_CENTER = { lat: 23.75, lng: 86.42 };

const severityStyles = {
  critical: 'bg-red-50 text-red-700 dark:bg-red-900/25 dark:text-red-300',
  high: 'bg-orange-50 text-orange-700 dark:bg-orange-900/25 dark:text-orange-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900/25 dark:text-amber-300',
  low: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300'
};

const Home = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const hi = language === 'hi';

  const [userLocation, setUserLocation] = useState(null);
  const [currentRisk, setCurrentRisk] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);

  /** Alerts + zone statistics in one pass; a failed call never blocks the page. */
  const loadOverview = useCallback(async () => {
    const [alertsResult, statsResult] = await Promise.allSettled([
      alertAPI.getAlerts({ limit: 4 }),
      riskAPI.getStatistics()
    ]);

    if (alertsResult.status === 'fulfilled' && alertsResult.value.data?.success) {
      setAlerts(alertsResult.value.data.data?.alerts || []);
    }
    if (statsResult.status === 'fulfilled' && statsResult.value.data?.success) {
      setStats(statsResult.value.data.data);
    }

    setLastSynced(new Date());
    setLoading(false);
  }, []);

  /**
   * Zone lookup first (authoritative, populated risk polygons), then the
   * in-browser IDW proxy so the card always shows a number for Jharia.
   */
  const resolveLocation = useCallback(async (lat, lng) => {
    try {
      const { data } = await riskAPI.checkLocation(lat, lng);
      const assessment = data?.data?.riskAssessment;
      if (data?.success && assessment?.isInRiskZone) {
        setCurrentRisk({
          riskLevel: assessment.riskLevel,
          subsidenceRate:
            assessment.subsidenceData?.averageRate ?? assessment.riskScore ?? null,
          confidence: assessment.psinsar?.confidence ?? null,
          source: 'risk-zone'
        });
        setLocating(false);
        return;
      }
    } catch (error) {
      // Out of a mapped polygon — fall through to the spatial proxy.
    }

    try {
      const { data } = await getLocationRiskAssessment(lat, lng);
      setCurrentRisk(data || null);
    } catch (error) {
      console.error('Failed to resolve location risk:', error);
      setCurrentRisk(null);
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();

    if (!navigator.geolocation) {
      setUserLocation(JHARIA_CENTER);
      resolveLocation(JHARIA_CENTER.lat, JHARIA_CENTER.lng);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserLocation(loc);
        resolveLocation(loc.lat, loc.lng);
      },
      () => {
        setUserLocation(JHARIA_CENTER);
        resolveLocation(JHARIA_CENTER.lat, JHARIA_CENTER.lng);
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  }, [loadOverview, resolveLocation]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadOverview();
    if (userLocation) await resolveLocation(userLocation.lat, userLocation.lng);
    setRefreshing(false);
  };

  const riskLevel = currentRisk?.riskLevel || 'stable';
  const rawRate = currentRisk?.subsidenceRate;
  const subsidenceRate =
    rawRate != null && Number.isFinite(Number(rawRate)) ? Number(rawRate) : null;
  const confidence =
    currentRisk?.confidence != null && Number.isFinite(Number(currentRisk.confidence))
      ? Math.round(Number(currentRisk.confidence))
      : null;
  const firstName = (user?.name || '').trim().split(' ')[0];
  const today = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const phoneNumbers = allPhones();
  const latestAlertDate = alerts[0]?.createdAt
    ? new Date(alerts[0].createdAt).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short'
      })
    : null;

  const quickActions = [
    {
      icon: MapPin,
      title: hi ? 'जोखिम जाँच' : 'Check my risk',
      body: hi ? 'GPS स्थान से विस्तृत स्कैन' : 'Detailed scan for your GPS point',
      path: '/dashboard/risk-check',
      accent: 'text-red-600 bg-red-50 dark:bg-red-900/25 dark:text-red-300'
    },
    {
      icon: Camera,
      title: t('home.submitReport'),
      body: hi ? 'दरार या धंसाव की फोटो भेजें' : 'Send a photo of a crack or sinkhole',
      path: '/dashboard/report',
      accent: 'text-sky-600 bg-sky-50 dark:bg-sky-900/25 dark:text-sky-300'
    },
    {
      icon: Satellite,
      title: hi ? 'सैटेलाइट डेटा' : 'Satellite data',
      body: hi ? 'Sentinel-1 समय-श्रृंखला' : 'Sentinel-1 time series',
      path: '/dashboard/satellite',
      accent: 'text-violet-600 bg-violet-50 dark:bg-violet-900/25 dark:text-violet-300'
    },
    {
      icon: Shield,
      title: t('home.safetyTips'),
      body: hi ? 'सुरक्षित रहने के कदम' : 'What to do before and after',
      path: '/dashboard/safety',
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/25 dark:text-emerald-300'
    }
  ];

  const kpis = [
    {
      label: hi ? 'आपके स्थान पर धंसाव' : 'Subsidence at your location',
      value: subsidenceRate != null ? subsidenceRate.toFixed(1) : null,
      loading: locating,
      suffix: 'mm/yr',
      icon: Activity,
      tone: 'text-red-600 bg-red-50 dark:bg-red-900/25 dark:text-red-300',
      footer: locating ? (
        <span>{hi ? 'स्थान खोजा जा रहा है…' : 'Locating…'}</span>
      ) : (
        <RiskBadge level={riskLevel} size="sm" />
      )
    },
    {
      label: hi ? 'डेटा विश्वसनीयता' : 'Data confidence',
      value: confidence,
      loading: locating,
      suffix: '%',
      icon: Target,
      tone: 'text-sky-600 bg-sky-50 dark:bg-sky-900/25 dark:text-sky-300',
      footer: hi ? '32 सेंटिनल-1 सीन' : '32 Sentinel-1 scenes'
    },
    {
      label: hi ? 'मैप किए गए जोखिम क्षेत्र' : 'Risk zones mapped',
      value: stats?.totalZones ?? null,
      loading,
      suffix: '',
      icon: MapPin,
      tone: 'text-violet-600 bg-violet-50 dark:bg-violet-900/25 dark:text-violet-300',
      footer: stats
        ? `${Math.round(stats.totalAffectedArea || 0)} km² ${hi ? 'कवर' : 'covered'}`
        : hi ? 'झरिया कोलफील्ड' : 'Jharia coalfield'
    },
    {
      label: hi ? 'हाल की चेतावनियाँ' : 'Recent alerts',
      value: alerts.length,
      loading,
      suffix: '',
      icon: Bell,
      tone: 'text-amber-600 bg-amber-50 dark:bg-amber-900/25 dark:text-amber-300',
      footer: latestAlertDate
        ? `${hi ? 'अंतिम' : 'Latest'} ${latestAlertDate}`
        : hi ? 'कोई नई चेतावनी नहीं' : 'No new alerts'
    }
  ];

  return (
    <div className="min-h-screen">
      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div className="border-b border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {today}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {firstName ? (hi ? `नमस्ते, ${firstName}` : `Hi, ${firstName}`) : t('home.title')}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                {hi
                  ? 'आपके आस-पास की धंसाव स्थिति, नवीनतम चेतावनियाँ और उपग्रह डेटा — एक जगह।'
                  : 'Ground movement around you, the latest alerts and the satellite data behind them — in one place.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {lastSynced && (
                <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-medium text-slate-500 dark:bg-gray-800 dark:text-slate-400 sm:flex">
                  <Clock className="h-3 w-3" />
                  {hi ? 'सिंक' : 'Synced'}{' '}
                  {lastSynced.toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              )}
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label={hi ? 'रिफ्रेश करें' : 'Refresh data'}
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-slate-300 dark:hover:bg-gray-700"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard/risk-check')}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-light dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                {hi ? 'विस्तृत जोखिम स्कैन' : 'Run a full risk scan'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ── KPI row ───────────────────────────────────────────────────── */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
                  <span
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${kpi.tone}`}
                  >
                    <kpi.icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 flex items-baseline gap-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {kpi.loading ? (
                    <span className="h-7 w-16 animate-pulse rounded bg-slate-100 dark:bg-gray-800" />
                  ) : (
                    <>
                      {kpi.value != null ? kpi.value : '—'}
                      {kpi.value != null && kpi.suffix && (
                        <span className="text-xs font-medium text-slate-400">{kpi.suffix}</span>
                      )}
                    </>
                  )}
                </p>
                <div className="mt-2 text-[11px] text-slate-400">{kpi.footer}</div>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Map + live panel ──────────────────────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-gray-800">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {hi ? 'झरिया जोखिम मैप' : 'Jharia risk map'}
                </h2>
                <p className="text-[11px] text-slate-400">
                  {hi ? 'किसी क्षेत्र पर क्लिक कर विवरण देखें' : 'Select a zone to open its detail'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                {hi ? 'लाइव' : 'Live'}
              </span>
            </div>

            <RiskMap
              userLocation={userLocation}
              height="380px"
              onZoneClick={(zone) => navigate('/dashboard/risk-check', { state: { zone } })}
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500 dark:border-gray-800 dark:text-slate-400">
              {[
                { label: hi ? 'गंभीर' : 'Critical', color: 'bg-red-600' },
                { label: hi ? 'उच्च' : 'High', color: 'bg-orange-500' },
                { label: hi ? 'मध्यम' : 'Moderate', color: 'bg-yellow-500' },
                { label: hi ? 'कम' : 'Low', color: 'bg-lime-600' },
                { label: hi ? 'स्थिर' : 'Stable', color: 'bg-emerald-600' }
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${item.color}`} />
                  {item.label}
                </span>
              ))}
              <span className="ml-auto inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border-2 border-white bg-blue-600 ring-1 ring-blue-600" />
                {hi ? 'आपका स्थान' : 'Your location'}
              </span>
            </div>
          </section>

          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {hi ? 'आपका क्षेत्र' : 'Your area'}
                  </p>
                  <p className="mt-2 flex items-baseline gap-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {locating ? (
                      <span className="h-8 w-20 animate-pulse rounded bg-slate-100 dark:bg-gray-800" />
                    ) : (
                      <>
                        {subsidenceRate != null ? subsidenceRate.toFixed(1) : '—'}
                        <span className="text-xs font-medium text-slate-400">mm/yr</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-900/25 dark:text-red-300">
                  <Activity className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-2">
                <RiskBadge level={riskLevel} />
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-red-600 transition-all duration-700"
                  style={{
                    width: subsidenceRate != null
                      ? `${Math.min((subsidenceRate / 50) * 100, 100)}%`
                      : '0%'
                  }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-slate-400">
                0 – 50 mm/yr {hi ? 'पैमाना' : 'scale'}
              </p>

              <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs dark:border-gray-800">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">{hi ? 'निर्देशांक' : 'Coordinates'}</dt>
                  <dd className="font-mono text-[11px] text-slate-700 dark:text-slate-200">
                    {userLocation
                      ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`
                      : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">{hi ? 'विश्वसनीयता' : 'Confidence'}</dt>
                  <dd className="font-medium text-slate-700 dark:text-slate-200">
                    {confidence != null ? `${confidence}%` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">{hi ? 'स्रोत' : 'Source'}</dt>
                  <dd className="font-medium text-slate-700 dark:text-slate-200">
                    {currentRisk?.source === 'risk-zone'
                      ? hi ? 'जोखिम क्षेत्र डेटाबेस' : 'Risk-zone database'
                      : hi ? 'स्पेशियल प्रॉक्सी' : 'Spatial proxy'}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => navigate('/dashboard/risk-check')}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-gray-700 dark:text-slate-200 dark:hover:bg-gray-800"
              >
                {hi ? 'पूरा विवरण देखें' : 'View full assessment'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0d1017] p-5 text-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    {hi ? 'सक्रिय विधि' : 'Active method'}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {hi ? 'बैकस्कैटर एम्पलीट्यूड' : 'Backscatter amplitude'}
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-sky-300">
                  <Satellite className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { value: 'GRD', label: hi ? 'उत्पाद' : 'Product' },
                  { value: '6d', label: hi ? 'रिविज़िट' : 'Revisit' },
                  { value: '±3–5', label: 'mm/yr' }
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-white/5 py-2">
                    <p className="text-xs font-semibold">{item.value}</p>
                    <p className="text-[9px] uppercase tracking-wide text-slate-500">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-slate-400">
                <Clock className="h-3 w-3 flex-shrink-0" />
                {hi
                  ? 'PS-InSAR सुधार रोडमैप पर — सटीकता <1 mm/yr'
                  : 'PS-InSAR upgrade on the roadmap — sub-millimetre accuracy'}
              </p>
            </section>

            <section className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300">
                  <Siren className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-red-900 dark:text-red-200">
                    {hi ? 'आपातकालीन सहायता' : 'Emergency help'}
                  </p>
                  <p className="text-[11px] text-red-700/80 dark:text-red-300/70">
                    {hi ? 'सोम–शनि, 10:00–18:00 IST' : 'Mon–Sat, 10:00–18:00 IST'}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {phoneNumbers.map((number) => (
                  <a
                    key={number}
                    href={telHref(number)}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:bg-red-900/20 dark:text-red-200 dark:hover:bg-red-900/40"
                  >
                    <span className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" />
                      {number}
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-wide text-red-500 dark:text-red-300">
                      {hi ? 'कॉल' : 'Call'}
                    </span>
                  </a>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigate('/dashboard/emergency')}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 text-[11px] font-semibold text-red-700 hover:underline dark:text-red-300"
              >
                {hi ? 'आपातकालीन नंबर और कदम' : 'Emergency numbers & evacuation steps'}
                <ArrowRight className="h-3 w-3" />
              </button>
            </section>
          </div>
        </div>

        {/* ── Alerts + quick actions ────────────────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-gray-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {hi ? 'हाल की चेतावनियाँ' : 'Recent alerts'}
              </h2>
              <button
                type="button"
                onClick={() => navigate('/dashboard/alerts')}
                className="text-[11px] font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                {hi ? 'सभी देखें' : 'View all'}
              </button>
            </div>

            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-gray-800">
                  <Bell className="h-5 w-5 text-slate-400" />
                </span>
                <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {hi ? 'अभी कोई चेतावनी नहीं' : 'No alerts right now'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {hi
                    ? 'नई चेतावनी आने पर यहाँ दिखेगी।'
                    : 'New advisories will appear here as soon as they are issued.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-gray-800">
                {alerts.slice(0, 4).map((alert) => (
                  <li key={alert.alertId}>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/alerts')}
                      className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-gray-800/60"
                    >
                      <span
                        className={`mt-0.5 flex-shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          severityStyles[alert.severity] || severityStyles.low
                        }`}
                      >
                        {alert.severity || 'info'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {alert.title?.[language] || alert.title?.en}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                          {alert.message?.[language] || alert.message?.en}
                        </span>
                      </span>
                      <span className="ml-2 flex-shrink-0 text-[11px] text-slate-400">
                        {alert.createdAt
                          ? new Date(alert.createdAt).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
                              day: 'numeric',
                              month: 'short'
                            })
                          : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('home.quickActions')}
            </h2>
            <div className="mt-3 grid gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.path}
                  type="button"
                  onClick={() => navigate(action.path)}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-left transition hover:border-slate-300 hover:bg-slate-50 dark:border-gray-800 dark:hover:border-gray-700 dark:hover:bg-gray-800/60"
                >
                  <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${action.accent}`}>
                    <action.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {action.title}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {action.body}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* ── Methodology ───────────────────────────────────────────────── */}
        <section
          id="methodology"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {hi ? 'धंसाव कैसे मापा जाता है' : 'How we measure subsidence'}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {hi
                  ? 'हर आंकड़े के पीछे दो SAR तकनीकें हैं — एक आज लाइव, दूसरी सटीकता के लिए विकास में।'
                  : 'Every number on this page comes from two SAR techniques: one running live today, one precision upgrade in development.'}
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-gray-800 dark:text-slate-400">
              <Satellite className="h-3 w-3" />
              Sentinel-1 · C-band
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <article className="rounded-xl border border-slate-200 p-4 dark:border-gray-800">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    01 · {hi ? 'सक्रिय' : 'Active'}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {hi ? 'बैकस्कैटर एम्पलीट्यूड विश्लेषण' : 'Backscatter amplitude analysis'}
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300">
                  {hi ? 'लाइव' : 'Live'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {hi
                  ? 'Sentinel-1 हर 6 दिन में C-band माइक्रोवेव पल्स भेजता है और परावर्तित तीव्रता दर्ज करता है। जमीन धंसने पर सतह की बनावट बदलती है, जिससे amplitude में मापने योग्य अंतर आता है। 32+ दृश्यों पर प्रति-पिक्सेल रैखिक रिग्रेशन से mm/वर्ष में दर निकलती है।'
                  : 'Sentinel-1 transmits C-band microwave pulses every 6 days and records the reflected intensity. As ground subsides the surface texture shifts, producing a measurable amplitude change. Per-pixel linear regression over 32+ scenes yields the rate in mm/year.'}
              </p>
              <ol className="mt-3 space-y-1.5">
                {[
                  'Sentinel-1 GRD → Google Earth Engine',
                  'VV/VH stack → Lee speckle filter',
                  'Per-pixel regression → subsidence rate',
                  'Rate raster → risk zones → API'
                ].map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400"
                  >
                    <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-500 dark:bg-gray-800 dark:text-slate-400">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
                <span className="font-semibold">{hi ? 'सीमा: ' : 'Limit: '}</span>
                {hi
                  ? 'यह अप्रत्यक्ष माप है — amplitude एक proxy है, सीधा विस्थापन नहीं। ~±5 mm अनिश्चितता, क्षेत्र-स्तरीय मैपिंग के लिए उपयुक्त।'
                  : 'Indirect measurement — amplitude is a proxy for displacement, not displacement itself. ~±5 mm uncertainty, suited to zone-level mapping.'}
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 p-4 dark:border-gray-800">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    02 · {hi ? 'रोडमैप' : 'Roadmap'}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    PS-InSAR interferometry
                  </h3>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500 dark:bg-gray-800 dark:text-slate-400">
                  {hi ? 'विकास में' : 'In development'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {hi
                  ? 'PS-InSAR amplitude के बजाय रडार सिग्नल के phase का उपयोग करता है, जो सीधे line-of-sight विस्थापन बताता है। स्थिर scatterers (इमारतें, खंभे, चट्टानें) वर्षों तक coherent रहते हैं — इन्हें ट्रैक करके सब-मिलीमीटर समय-श्रृंखला मिलती है।'
                  : 'PS-InSAR reads the phase of the complex signal, which encodes line-of-sight displacement directly. Persistent scatterers — facades, pylons, rock outcrops — stay coherent over years, and tracking them yields a sub-millimetre time series.'}
              </p>
              <ol className="mt-3 space-y-1.5">
                {[
                  'SLC stack (20+) → coregistration to master',
                  'Amplitude dispersion → PS candidate selection',
                  'Differential interferograms → SNAPHU unwrapping',
                  'APS removal → displacement velocity map'
                ].map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400"
                  >
                    <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-500 dark:bg-gray-800 dark:text-slate-400">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-[11px] leading-relaxed text-sky-800 dark:bg-sky-900/20 dark:text-sky-200">
                <span className="font-semibold">{hi ? 'प्रभाव: ' : 'Impact: '}</span>
                {hi
                  ? 'बैकस्कैटर क्षेत्र-स्तरीय जोखिम देता है; PS-InSAR प्रत्येक भवन के स्तर पर विस्थापन देगा — लक्षित निकासी योजना के लिए।'
                  : 'Where backscatter gives zone-level risk, PS-InSAR will resolve displacement building by building — enabling targeted evacuation planning.'}
              </p>
            </article>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-gray-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-gray-800/60">
                <tr>
                  {[
                    hi ? 'मापदंड' : 'Parameter',
                    hi ? 'बैकस्कैटर' : 'Backscatter',
                    'PS-InSAR'
                  ].map((header) => (
                    <th
                      key={header}
                      className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {[
                  [hi ? 'माप का आधार' : 'Measurement', 'Amplitude (indirect)', 'Phase (direct)'],
                  [hi ? 'सटीकता' : 'Accuracy', '±3–5 mm/yr', '<1 mm/yr'],
                  [hi ? 'स्थानिक विभेदन' : 'Spatial detail', 'Zone (10 m pixel)', 'Point-level'],
                  [hi ? 'आवश्यक डेटा' : 'Required data', 'Sentinel-1 GRD', 'Sentinel-1 SLC'],
                  [hi ? 'न्यूनतम दृश्य' : 'Min. scenes', '6–10', '20–30'],
                  [hi ? 'स्थिति' : 'Status', hi ? 'लाइव' : 'Live', hi ? 'विकास में' : 'Development']
                ].map(([param, backscatter, psinsar]) => (
                  <tr key={param}>
                    <td className="px-4 py-2 font-medium text-slate-500 dark:text-slate-400">{param}</td>
                    <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{backscatter}</td>
                    <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{psinsar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
