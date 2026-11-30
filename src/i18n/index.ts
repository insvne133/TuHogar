import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it, type Dict, type Key } from './it';
import { pt } from './pt';

export type { Key };
export type Lang = 'it' | 'es' | 'en' | 'fr' | 'de' | 'pt';

export const LANGS: { id: Lang; name: string; flag: string; locale: string }[] = [
  { id: 'it', name: 'Italiano', flag: '🇮🇹', locale: 'it-IT' },
  { id: 'es', name: 'Español', flag: '🇪🇸', locale: 'es-ES' },
  { id: 'en', name: 'English', flag: '🇬🇧', locale: 'en-GB' },
  { id: 'fr', name: 'Français', flag: '🇫🇷', locale: 'fr-FR' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪', locale: 'de-DE' },
  { id: 'pt', name: 'Português', flag: '🇵🇹', locale: 'pt-PT' },
];

const DICTS: Record<Lang, Dict> = { it, es, en, fr, de, pt };

export const isLang = (x: unknown): x is Lang => typeof x === 'string' && x in DICTS;
export const localeOf = (l: Lang) => LANGS.find((x) => x.id === l)!.locale;
export const langName = (l: Lang) => LANGS.find((x) => x.id === l)!.name;

/** Lingua del dispositivo, se è fra quelle supportate. */
export function deviceLang(): Lang {
  const nav = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const l of nav) {
    const short = l.slice(0, 2).toLowerCase();
    if (isLang(short)) return short;
  }
  return 'it';
}

export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function makeT(lang: Lang): T {
  const dict = DICTS[lang] ?? it;
  return (key, vars) => {
    let s = dict[key] ?? it[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
}

interface TranslatorLike {
  translate(text: string): Promise<string>;
}
interface TranslatorStatic {
  availability?(opts: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(opts: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorLike>;
}

const TIMEOUT_MS = 8000;

/**
 * Traduce con il traduttore integrato nel browser (gratis, sul dispositivo, Chrome ed Edge recenti).
 * Restituisce null se non è disponibile o non risponde entro 8 secondi: allora si usa Google Traduttore.
 */
export async function translateText(text: string, from: Lang, to: Lang, timeoutMs = TIMEOUT_MS): Promise<string | null> {
  const T = (globalThis as unknown as { Translator?: TranslatorStatic }).Translator;
  if (!T?.create) return null;
  const opts = { sourceLanguage: from, targetLanguage: to };
  const work = (async () => {
    if (T.availability && (await T.availability(opts)) === 'unavailable') return null;
    const tr = await T.create(opts);
    return await tr.translate(text);
  })().catch(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  const out = await Promise.race([work, timeout]);
  clearTimeout(timer);
  return out;
}

export function googleTranslateUrl(text: string, from: Lang, to: Lang): string {
  const p = new URLSearchParams({ sl: from, tl: to, text, op: 'translate' });
  return `https://translate.google.com/?${p.toString()}`;
}
