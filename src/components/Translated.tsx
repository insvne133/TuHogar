import { useEffect, useState } from 'react';
import { useI18n } from '../hooks';
import { googleTranslateUrl, langName, translateText, type Lang } from '../i18n';

const cache = new Map<string, Promise<string | null>>();
function cachedTranslate(text: string, from: Lang, to: Lang) {
  const key = `${from}|${to}|${text}`;
  let p = cache.get(key);
  if (!p) {
    p = translateText(text, from, to);
    cache.set(key, p);
  }
  return p;
}

/**
 * Mostra un testo scritto da un coinquilino nella lingua di chi legge.
 * Traduce da solo con il traduttore del browser (gratis, sul dispositivo);
 * se non c'è, mostra l'originale con un link a Google Traduttore.
 */
export function Translated({ text, from }: { text: string; from?: Lang }) {
  const { lang, t } = useI18n();
  const need = !!from && from !== lang && text.trim().length > 0;
  const [result, setResult] = useState<{ key: string; text: string | null } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const key = `${from}|${lang}|${text}`;

  useEffect(() => {
    if (!need || !from) return;
    let alive = true;
    void cachedTranslate(text, from, lang).then((r) => {
      if (alive) setResult({ key, text: r });
    });
    return () => {
      alive = false;
    };
  }, [need, text, from, lang, key]);

  if (!need || !from) return <>{text}</>;
  const translated = result?.key === key ? result.text : undefined;

  if (translated && !showOriginal) {
    return (
      <>
        <span lang={lang}>{translated}</span>
        <button type="button" className="tr-note" onClick={() => setShowOriginal(true)}>
          {t('translated_from', { l: langName(from) })}
        </button>
      </>
    );
  }
  return (
    <>
      <span lang={from}>{text}</span>
      {translated ? (
        <button type="button" className="tr-note" onClick={() => setShowOriginal(false)}>
          {t('show_translation')}
        </button>
      ) : translated === null ? (
        <a className="tr-note" href={googleTranslateUrl(text, from, lang)} target="_blank" rel="noreferrer" title={t('translate_fallback')}>
          🌐 {t('translate')} ↗
        </a>
      ) : null}
    </>
  );
}
