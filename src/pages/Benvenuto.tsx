import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { LANGS, deviceLang, makeT, type Lang } from '../i18n';
import { ErrorText } from '../components/ui';

/** Primo accesso: ognuno sceglie la propria lingua madre e l'app si mostra subito in quella lingua. */
export function Benvenuto() {
  const { setup } = useStore();
  const [lang, setLang] = useState<Lang>(deviceLang);
  const t = makeT(lang);
  const [name, setName] = useState('');
  const [house, setHouse] = useState('');
  const [example, setExample] = useState(true);
  const [error, setError] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(true);
    setup({ name: name.trim(), lang, house: house.trim() || t('ob_house_default'), example });
  };

  return (
    <main className="welcome" lang={lang}>
      <form className="card welcome-card form" onSubmit={submit} noValidate>
        <span className="logo big" aria-hidden="true">
          ⌂
        </span>
        <h1>{t('ob_title')}</h1>
        <p className="muted">{t('ob_sub')}</p>

        <fieldset className="langs">
          <legend>{t('ob_lang')}</legend>
          {LANGS.map((l) => (
            <label key={l.id} className={`lang-opt${lang === l.id ? ' active' : ''}`}>
              <input type="radio" name="lang" value={l.id} checked={lang === l.id} onChange={() => setLang(l.id)} />
              <span aria-hidden="true">{l.flag}</span> {l.name}
            </label>
          ))}
        </fieldset>

        <label>
          {t('ob_name')}
          <input value={name} onChange={(e) => { setName(e.target.value); setError(false); }} maxLength={30} autoComplete="given-name" />
        </label>
        <label>
          {t('ob_house')}
          <input value={house} onChange={(e) => setHouse(e.target.value)} placeholder={t('ob_house_default')} maxLength={40} />
        </label>
        <label className="check">
          <input type="checkbox" checked={example} onChange={(e) => setExample(e.target.checked)} />
          {t('ob_example')}
        </label>
        <ErrorText>{error && t('e_ob_name')}</ErrorText>
        <button className="btn primary" type="submit">
          {t('ob_start')}
        </button>
      </form>
    </main>
  );
}
