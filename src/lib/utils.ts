import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Приводит ссылку к http(s) URL. Если схема не указана — добавляет https://.
 * Бросает Error с понятным текстом, если ссылка некорректна или опасна.
 */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // «example.com:8080/x» — это хост с портом, а не схема; «javascript:...» и «mailto:...» — схемы.
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  const looksLikeScheme =
    Boolean(schemeMatch) &&
    (!schemeMatch![1].includes('.') || trimmed.slice(schemeMatch![0].length).startsWith('//'));
  const withScheme = looksLikeScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Проверьте ссылку: похоже, в адресе опечатка');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Ссылка должна начинаться с http:// или https://');
  }
  if (!parsed.hostname.includes('.')) {
    throw new Error('Проверьте ссылку: не найден домен');
  }

  return parsed.toString();
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function pluralize(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}
