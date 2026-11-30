import { useEffect, useState } from 'react';
import { useI18n } from '../hooks';
import { googleTranslateUrl, langName, translateText, type Lang } from '../i18n';

const pending = new Map<string, Promise<string | null>>();
function cachedTranslate(text: string, from: Lang, to: Lang) {
  const key = `${from}|${to}|${text}`;
  let p = pending.get(key);
  if (!p) {
    p = translateText(text, from, to).then((r) => {
      if (r === null) pending.delete(key); // riprova la prossima volta (es. tornata la rete)
      return r;
    });
    pending.set(key, p);
  }
  return p;
}

/**
 * Testo scritto da un coinquilino: sopra l'originale, sotto la traduzione nella lingua di chi legge.
 * Così ognuno scrive nella propria lingua e tutti capiscono.
 */
export function Translated({ text, from }: { text: string; from?: Lang }) {
  const { lang, t } = useI18n();
  const need = !!from && from !== lang && text.trim().length > 0;
  const key = `${from}|${lang}|${text}`;
  const [result, setResult] = useState<{ key: string; text: string | null } | null>(null);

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
  return (
    <span className="tr">
      <span className="tr-original" lang={from}>
        {text}
      </span>
      {translated ? (
        <span className="tr-line" lang={lang}>
          <span className="tr-label" aria-label={t('translated_from', { l: langName(from), m: langName(lang) })}>
            🌐
          </span>{' '}
          {translated}
        </span>
      ) : translated === null ? (
        <a className="tr-line tr-link" href={googleTranslateUrl(text, from, lang)} target="_blank" rel="noreferrer" title={t('translate_fallback')}>
          🌐 {t('translate')} ↗
        </a>
      ) : (
        <span className="tr-line tr-wait" aria-hidden="true">
          🌐 …
        </span>
      )}
    </span>
  );
}
