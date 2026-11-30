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

const BROWSER_TIMEOUT_MS = 4000;
const SERVICE_TIMEOUT_MS = 8000;
const CACHE_KEY = 'tuhogar:tr';
const CACHE_MAX = 400;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([p.catch(() => null), timeout]).finally(() => clearTimeout(timer));
}

/** Traduttore integrato nel browser (Chrome ed Edge recenti): gratis e sul dispositivo. */
async function browserTranslate(text: string, from: Lang, to: Lang, ms: number): Promise<string | null> {
  const T = (globalThis as unknown as { Translator?: TranslatorStatic }).Translator;
  if (!T?.create) return null;
  const opts = { sourceLanguage: from, targetLanguage: to };
  return withTimeout(
    (async () => {
      if (T.availability && (await T.availability(opts)) === 'unavailable') return null;
      const tr = await T.create(opts);
      return await tr.translate(text);
    })(),
    ms,
  );
}

/** Divide i testi lunghi in pezzi da max 450 caratteri (limite del servizio), senza spezzare le frasi se possibile. */
export function chunks(text: string, max = 450): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let cur = '';
  for (const part of text.split(/(?<=[.!?\n])\s+/)) {
    if ((cur + ' ' + part).trim().length > max && cur) {
      out.push(cur.trim());
      cur = '';
    }
    if (part.length > max) {
      for (let i = 0; i < part.length; i += max) out.push(part.slice(i, i + max));
    } else cur += ' ' + part;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Servizio gratuito MyMemory (funziona anche su iPhone). Limite gratuito giornaliero per dispositivo. */
async function serviceTranslate(text: string, from: Lang, to: Lang, ms: number): Promise<string | null> {
  if (typeof fetch === 'undefined' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return null;
  const parts: string[] = [];
  for (const c of chunks(text)) {
    const url = `https://api.mymemory.translated.net/get?${new URLSearchParams({ q: c, langpair: `${from}|${to}` }).toString()}`;
    const res = await withTimeout(fetch(url).then((r) => (r.ok ? r.json() : null)), ms);
    const data = res as { responseStatus?: number | string; responseData?: { translatedText?: string } } | null;
    const out = data?.responseData?.translatedText;
    if (!data || Number(data.responseStatus) !== 200 || !out || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) return null;
    parts.push(decodeEntities(out));
  }
  return parts.join(' ');
}

function decodeEntities(s: string): string {
  return s.replace(/&#39;|&quot;|&amp;|&lt;|&gt;/g, (m) => ({ '&#39;': "'", '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>' })[m] ?? m);
}

function readCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}
function writeCache(key: string, value: string) {
  try {
    const c = readCache();
    c[key] = value;
    const keys = Object.keys(c);
    for (const k of keys.slice(0, Math.max(0, keys.length - CACHE_MAX))) delete c[k];
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* memoria piena: la traduzione si rifà la prossima volta */
  }
}

/**
 * Traduce un testo scritto da un coinquilino nella lingua di chi legge.
 * Ordine: traduzioni già fatte (salvate sul telefono) → traduttore del browser → servizio MyMemory.
 * Restituisce null se nessuno risponde: allora si mostra un link a Google Traduttore.
 */
export async function translateText(text: string, from: Lang, to: Lang, timeoutMs = BROWSER_TIMEOUT_MS): Promise<string | null> {
  if (from === to || !text.trim()) return text;
  const key = `${from}|${to}|${text}`;
  const cached = typeof localStorage !== 'undefined' ? readCache()[key] : undefined;
  if (cached) return cached;
  const out = (await browserTranslate(text, from, to, timeoutMs)) ?? (await serviceTranslate(text, from, to, SERVICE_TIMEOUT_MS));
  if (out && typeof localStorage !== 'undefined') writeCache(key, out);
  return out;
}

export function googleTranslateUrl(text: string, from: Lang, to: Lang): string {
  const p = new URLSearchParams({ sl: from, tl: to, text, op: 'translate' });
  return `https://translate.google.com/?${p.toString()}`;
}
