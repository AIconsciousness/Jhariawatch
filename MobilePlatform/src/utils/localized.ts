import type { LocalizedText } from '@/src/types/api';

export function localizedText(value: LocalizedText | string | string[] | undefined, language: 'en' | 'hi' = 'en') {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join('\n');
  return value[language] || value.en || value.hi || '';
}

export function formatNumber(value: number | undefined, decimals = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--';
  return value.toLocaleString(undefined, { maximumFractionDigits: decimals });
}
