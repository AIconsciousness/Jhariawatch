import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import NewsCard, { NewsSkeleton } from '../components/NewsCard';
import Reveal from '../components/Reveal';
import { NEWS_CATEGORIES, NEWS_CATEGORY_KEYS } from '../config/news';
import { useNews, relativeTime } from '../hooks/useNews';
import { AlertCircle, ArrowLeft, ExternalLink, Newspaper, RefreshCw } from 'lucide-react';

/**
 * Full news page. Everything on it comes from `GET /api/news`, i.e. the same
 * live Google News feed the mobile app shows - no editorial filler.
 */
const News = () => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const { items, meta, loading, error, refetch } = useNews(24);
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.category === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    const map = { all: items.length };
    items.forEach((item) => {
      map[item.category] = (map[item.category] || 0) + 1;
    });
    return map;
  }, [items]);

  const chips = [
    { key: 'all', label: hi ? 'सभी' : 'All' },
    ...NEWS_CATEGORY_KEYS.map((key) => ({
      key,
      label: hi ? NEWS_CATEGORIES[key].hi : NEWS_CATEGORIES[key].en
    }))
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950">
      <PublicHeader />
      <section className="relative overflow-hidden bg-[#070b16] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
            backgroundSize: '56px 56px'
          }}
        />
        <div className="jw-blob pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="jw-blob-slow pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {hi ? 'होम पर लौटें' : 'Back to home'}
          </Link>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                <Newspaper className="h-3.5 w-3.5" />
                {hi ? 'लाइव समाचार' : 'Live news feed'}
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                {hi ? 'झरिया और धंसाव की ताज़ा खबरें' : 'Jharia & subsidence news, live'}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                {hi
                  ? 'खदान आग, भूमि धंसाव, पुनर्वास और नीति से जुड़ी खबरें — सीधे Google News से, हर 15 मिनट में अपडेट।'
                  : 'Mine fires, land subsidence, rehabilitation and policy coverage, pulled straight from Google News and refreshed every 15 minutes.'}
              </p>
            </div>

            <button
              type="button"
              onClick={refetch}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              {hi ? 'रीफ़्रेश करें' : 'Refresh'}
            </button>
          </div>

          {meta.fetchedAt ? (
            <p className="mt-5 text-xs text-slate-500">
              {hi ? 'अंतिम सिंक' : 'Last synced'} {relativeTime(meta.fetchedAt, language)} ·{' '}
              {meta.cached ? (hi ? 'कैश्ड फ़ीड' : 'cached feed') : hi ? 'लाइव फ़ेच' : 'live fetch'}
            </p>
          ) : null}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const active = filter === chip.key;
            const count = counts[chip.key] || 0;
            if (chip.key !== 'all' && count === 0 && !loading) return null;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {chip.label}
                <span className={active ? 'text-white/70 dark:text-slate-900/60' : 'text-slate-400'}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {error ? (
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {hi ? 'समाचार फ़ीड अभी उपलब्ध नहीं है' : 'News feed is unavailable right now'}
              </p>
              <p className="mt-1 text-sm text-amber-800/80 dark:text-amber-200/70">
                {hi
                  ? 'यह Google News स्रोत से अस्थायी रुकावट है। कुछ मिनट में फिर कोशिश करें।'
                  : 'This is a temporary interruption from the Google News source. Try again in a couple of minutes.'}
              </p>
              <button
                type="button"
                onClick={refetch}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {hi ? 'फिर कोशिश करें' : 'Try again'}
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading && items.length === 0
            ? Array.from({ length: 6 }).map((_, index) => <NewsSkeleton key={`skeleton-${index}`} />)
            : filtered.map((item, index) => (
                <Reveal key={item.id} delay={Math.min(index, 6) * 60}>
                  <NewsCard item={item} language={language} />
                </Reveal>
              ))}
        </div>

        {!loading && !error && filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
            <Newspaper className="mx-auto h-8 w-8 text-slate-300 dark:text-gray-600" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-gray-200">
              {hi ? 'इस श्रेणी में अभी कोई खबर नहीं' : 'Nothing in this category yet'}
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-3 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {hi ? 'सभी खबरें देखें' : 'Show all news'}
            </button>
          </div>
        ) : null}

        <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <ExternalLink className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
            {hi
              ? 'हर खबर मूल प्रकाशक की साइट पर खुलती है। हम खबरें न बनाते हैं, न बदलते हैं।'
              : 'Every headline opens on the original publisher’s site. We neither generate nor edit these stories.'}
          </p>
          <Link to="/" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
            {hi ? 'होम पर जाएं' : 'Back to home'}
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default News;
