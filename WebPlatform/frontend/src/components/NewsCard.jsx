import React from 'react';
import { SketchArrowUpRight, SketchClock } from './SketchIcons';
import { categoryMeta } from '../config/news';
import { relativeTime, formatNewsDate } from '../hooks/useNews';

const Chip = ({ category, language }) => {
  const meta = categoryMeta(category);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${meta.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {language === 'hi' ? meta.hi : meta.en}
    </span>
  );
};

/**
 * One article from the live Google News feed.
 *
 * `feature` = large hero card used at the top of the list,
 * `compact` = image-left row used in the grid and on /news.
 */
const NewsCard = ({ item, language = 'en', variant = 'compact' }) => {
  const meta = categoryMeta(item.category);
  const age = relativeTime(item.publishedAt, language);

  const wrapperProps = {
    href: item.url,
    target: '_blank',
    rel: 'noreferrer noopener',
    className:
      'group relative flex overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_24px_60px_-28px_rgba(15,23,42,0.45)] dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700'
  };

  if (variant === 'feature') {
    return (
      <a {...wrapperProps} className={`${wrapperProps.className} flex-col`}>
        <div className="relative h-52 w-full overflow-hidden sm:h-64">
          <img
            src={meta.image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <Chip category={item.category} language={language} />
            {age ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
                <SketchClock className="h-3.5 w-3.5" />
                {age}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
          <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
            {item.title}
          </h3>
          {item.snippet ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-gray-400">
              {item.snippet}
            </p>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-1">
            <span className="truncate text-xs font-medium text-slate-500 dark:text-gray-500">
              {item.source}
              {item.publishedAt ? ` · ${formatNewsDate(item.publishedAt, language)}` : ''}
            </span>
            <span className="inline-flex flex-shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {language === 'hi' ? 'पढ़ें' : 'Read'}
              <SketchArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </a>
    );
  }

  return (
    <a {...wrapperProps} className={`${wrapperProps.className} flex-row`}>
      <div className="relative h-auto w-28 flex-shrink-0 overflow-hidden sm:w-36">
        <img
          src={meta.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip category={item.category} language={language} />
          {age ? (
            <span className="text-[11px] font-medium text-slate-400 dark:text-gray-500">{age}</span>
          ) : null}
        </div>
        <h3 className="line-clamp-3 text-sm font-semibold leading-snug text-slate-900 dark:text-gray-100">
          {item.title}
        </h3>
        <span className="mt-auto truncate text-[11px] font-medium text-slate-500 dark:text-gray-500">
          {item.source}
        </span>
      </div>
    </a>
  );
};

export const NewsSkeleton = ({ variant = 'compact' }) =>
  variant === 'feature' ? (
    <div className="lg:col-span-2 animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="h-52 bg-slate-100 dark:bg-gray-800 sm:h-64" />
      <div className="space-y-3 p-6">
        <div className="h-5 w-4/5 rounded bg-slate-100 dark:bg-gray-800" />
        <div className="h-4 w-full rounded bg-slate-100 dark:bg-gray-800" />
        <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-gray-800" />
      </div>
    </div>
  ) : (
    <div className="flex animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="w-28 bg-slate-100 dark:bg-gray-800 sm:w-36" />
      <div className="flex-1 space-y-2 p-4">
        <div className="h-4 w-20 rounded bg-slate-100 dark:bg-gray-800" />
        <div className="h-4 w-full rounded bg-slate-100 dark:bg-gray-800" />
        <div className="h-4 w-2/3 rounded bg-slate-100 dark:bg-gray-800" />
      </div>
    </div>
  );

export default NewsCard;
