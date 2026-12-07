/**
 * Shared metadata for the news feed used by the landing page and /news.
 *
 * The backend (`GET /api/news`) proxies Google News RSS and classifies each
 * item into one of these categories, so this file only holds presentation
 * details: bilingual labels, chip colours and a matching photograph from
 * `public/assets`.
 */
export const NEWS_CATEGORIES = {
  fire: {
    en: 'Mine fire',
    hi: 'खदान आग',
    image: '/assets/jharia-fire.jpg',
    chip: 'bg-red-50 text-red-700 ring-red-100 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20',
    dot: 'bg-red-500'
  },
  subsidence: {
    en: 'Subsidence',
    hi: 'धंसाव',
    image: '/assets/subsidence.jpg',
    chip: 'bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20',
    dot: 'bg-amber-500'
  },
  rehabilitation: {
    en: 'Rehabilitation',
    hi: 'पुनर्वास',
    image: '/assets/_91321668_ronny-sen-jharia-the-end-02.jpg',
    chip: 'bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20',
    dot: 'bg-sky-500'
  },
  policy: {
    en: 'Policy',
    hi: 'नीति',
    image: '/assets/Jharia-Master-Plan-Image.jpg',
    chip: 'bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20',
    dot: 'bg-violet-500'
  },
  coalfield: {
    en: 'Coalfield',
    hi: 'कोयला क्षेत्र',
    image: '/assets/opencast-coal-jharia.jpg',
    chip: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-500/20',
    dot: 'bg-slate-500'
  }
};

export const NEWS_CATEGORY_KEYS = Object.keys(NEWS_CATEGORIES);

export const categoryMeta = (key) => NEWS_CATEGORIES[key] || NEWS_CATEGORIES.coalfield;

export const categoryLabel = (key, language = 'en') => {
  const meta = categoryMeta(key);
  return language === 'hi' ? meta.hi : meta.en;
};
