import { describe, expect, it as test } from 'vitest';
import { it } from './it';
import { es } from './es';
import { en } from './en';
import { fr } from './fr';
import { de } from './de';
import { pt } from './pt';
import { LANGS, chunks, googleTranslateUrl, makeT, translateText } from './index';

const dicts = { es, en, fr, de, pt };
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('traduzioni', () => {
  test('ogni lingua ha tutte le chiavi, nessuna vuota, con gli stessi segnaposto', () => {
    for (const [lang, d] of Object.entries(dicts)) {
      for (const k of Object.keys(it) as (keyof typeof it)[]) {
        expect(d[k], `${lang}.${k}`).toBeTruthy();
        expect(placeholders(d[k]), `${lang}.${k}`).toBe(placeholders(it[k]));
      }
    }
  });
  test('ogni lingua elencata ha un dizionario', () => {
    expect(LANGS.map((l) => l.id).sort()).toEqual(['de', 'en', 'es', 'fr', 'it', 'pt']);
  });
  test('sostituisce i segnaposto', () => {
    expect(makeT('es')('owes', { a: 'Ana', x: '5 €', b: 'Luca' })).toBe('Ana debe 5 € a Luca');
    expect(makeT('en')('tab_todo', { n: 3 })).toBe('To do (3)');
  });
  test('il traduttore che non risponde non blocca: restituisce null dopo il tempo massimo', async () => {
    const g = globalThis as unknown as { Translator?: unknown };
    const realFetch = globalThis.fetch;
    globalThis.fetch = (() => Promise.reject(new Error('offline'))) as typeof fetch;
    g.Translator = { availability: () => new Promise(() => {}), create: () => new Promise(() => {}) };
    expect(await translateText('Ciao', 'it', 'es', 20)).toBeNull();
    g.Translator = { create: async () => ({ translate: async (s: string) => `[es] ${s}` }) };
    expect(await translateText('Ciao', 'it', 'es', 1000)).toBe('[es] Ciao');
    delete g.Translator;
    // Senza traduttore del browser usa il servizio gratuito
    globalThis.fetch = (async () => new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'Hola &amp; adiós' } }))) as typeof fetch;
    expect(await translateText('Ciao e addio', 'it', 'es')).toBe('Hola & adiós');
    // Quota finita: niente traduzione inventata
    globalThis.fetch = (async () => new Response(JSON.stringify({ responseStatus: 429, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS' } }))) as typeof fetch;
    expect(await translateText('Buonanotte', 'it', 'es')).toBeNull();
    expect(await translateText('Uguale', 'it', 'it')).toBe('Uguale');
    globalThis.fetch = realFetch;
  });
  test('i testi lunghi si dividono in pezzi senza perdere nulla', () => {
    const long = Array.from({ length: 40 }, (_, i) => `Frase numero ${i}.`).join(' ');
    const parts = chunks(long, 100);
    expect(parts.every((p) => p.length <= 100)).toBe(true);
    expect(parts.join(' ')).toBe(long);
  });
  test('link a Google Traduttore con lingue giuste', () => {
    const u = new URL(googleTranslateUrl('¿Cenamos?', 'es', 'it'));
    expect(u.searchParams.get('sl')).toBe('es');
    expect(u.searchParams.get('tl')).toBe('it');
    expect(u.searchParams.get('text')).toBe('¿Cenamos?');
  });
});
