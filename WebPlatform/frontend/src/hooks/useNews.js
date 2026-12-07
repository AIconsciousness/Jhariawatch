import { useCallback, useEffect, useRef, useState } from 'react';
import { newsAPI } from '../services/api';

/**
 * "3 h", "2 d" style stamp used by the news cards. Hindi keeps the same
 * compact numerals because it reads naturally next to a timestamp.
 */
export const relativeTime = (iso, language = 'en') => {
  if (!iso) return null;
  const diff = Date.now() - Date.parse(iso);
  if (Number.isNaN(diff)) return null;

  const units =
    language === 'hi'
      ? { min: 'मिनट', hour: 'घंटे', day: 'दिन', month: 'माह' }
      : { min: 'min', hour: 'h', day: 'd', month: 'mo' };

  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return language === 'hi' ? 'अभी' : 'just now';
  if (minutes < 60) return `${minutes} ${units.min}`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${units.hour}`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${units.day}`;

  return `${Math.round(days / 30)} ${units.month}`;
};

export const formatNewsDate = (iso, language = 'en') => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

/**
 * The backend strips most HTML entities, but Google News snippets can still
 * carry double-escaped ones (`&amp;nbsp;`). Normalise everything before it
 * reaches the UI.
 */
const ENTITY_MAP = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&lt;': '<',
  '&gt;': '>'
};

export const cleanText = (value) => {
  if (!value) return '';
  let text = String(value);
  for (let pass = 0; pass < 3; pass += 1) {
    const next = text.replace(/&(nbsp|amp|quot|#39|apos|lt|gt);/g, (match) => ENTITY_MAP[match] || match);
    if (next === text) break;
    text = next;
  }
  return text.replace(/\s+/g, ' ').trim();
};

const normalizeItem = (item) => ({
  ...item,
  title: cleanText(item?.title),
  snippet: cleanText(item?.snippet),
  source: cleanText(item?.source) || 'Google News'
});

/**
 * Live news feed from `GET /api/news` (Google News RSS proxy on the backend).
 * Returns real, linked articles - nothing is generated client-side.
 */
export const useNews = (limit = 6) => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ fetchedAt: null, cached: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await newsAPI.getNews(limit);
      if (!alive.current) return;
      const payload = response?.data?.data || {};
      const list = Array.isArray(payload.items) ? payload.items.map(normalizeItem) : [];
      setItems(list);
      setMeta({ fetchedAt: payload.fetchedAt || null, cached: Boolean(payload.cached) });
    } catch (err) {
      if (!alive.current) return;
      setItems([]);
      setError(err?.response?.status === 503 ? 'unavailable' : 'network');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  return { items, meta, loading, error, refetch: load };
};
