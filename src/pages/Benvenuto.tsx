import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { LANGS, deviceLang, makeT, type Key, type Lang } from '../i18n';
import { Chip, ErrorText } from '../components/ui';
import welcomeImg from '../assets/welcome.webp';

/** Codice invito arrivato con il link «?invito=ABCD1234». */
function inviteFromUrl(): string {
  try {
    return (new URLSearchParams(location.search).get('invito') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  } catch {
    return '';
  }
}

/** Primo accesso: ognuno sceglie la propria lingua madre e l'app si mostra subito in quella lingua. */
export function Benvenuto() {
  const { setup, sync } = useStore();
  const [lang, setLang] = useState<Lang>(deviceLang);
  const t = makeT(lang);
  const [code, setCode] = useState(inviteFromUrl);
  const [mode, setMode] = useState<'new' | 'join'>(() => (sync.available && code ? 'join' : 'new'));
  const [name, setName] = useState('');
  const [house, setHouse] = useState('');
  const [example, setExample] = useState(false);
  const [error, setError] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return; // doppio clic
    if (!name.trim()) return setError('e_ob_name');
    if (mode === 'new') return setup({ name: name.trim(), lang, house: house.trim() || t('ob_house_default'), example });
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) return setError('e_code_empty');
    if (clean.length !== 8) return setError('e_code_wrong');
    setBusy(true);
    const err = await sync.join(clean, name.trim(), lang);
    setBusy(false);
    if (err) return setError(err);
    // Tolgo il codice dall'indirizzo, così ricaricando non riparte l'invito.
    history.replaceState(null, '', location.pathname + location.hash);
  };

  return (
    <main className="welcome" lang={lang}>
      <form className="card welcome-card form" onSubmit={submit} noValidate>
        <img className="welcome-img" src={welcomeImg} alt="" width={1200} height={840} />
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

        {sync.available && (
          <div className="mode-switch" role="group">
            <Chip active={mode === 'new'} onClick={() => { setMode('new'); setError(null); }}>
              {t('ob_new_house')}
            </Chip>
            <Chip active={mode === 'join'} onClick={() => { setMode('join'); setError(null); }}>
              {t('ob_have_code')}
            </Chip>
          </div>
        )}

        <label>
          {t('ob_name')}
          <input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} maxLength={30} autoComplete="given-name" />
        </label>

        {mode === 'new' ? (
          <>
            <label>
              {t('ob_house')}
              <input value={house} onChange={(e) => setHouse(e.target.value)} placeholder={t('ob_house_default')} maxLength={40} />
            </label>
            <label className="check">
              <input type="checkbox" checked={example} onChange={(e) => setExample(e.target.checked)} />
              {t('ob_example')}
            </label>
          </>
        ) : (
          <label>
            {t('ob_code')}
            <input
              className="code-input"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(null); }}
              placeholder="ABCD-2345"
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        )}

        <ErrorText>{error && t(error)}</ErrorText>
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? t('ob_joining') : t('ob_start')}
        </button>
      </form>
    </main>
  );
}
