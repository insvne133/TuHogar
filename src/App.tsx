import { useEffect, useState } from 'react';
import { useStore } from './store';
import { useI18n } from './hooks';
import type { Key } from './i18n';
import { applyIcon, applyTheme } from './theme';
import { dueSoon } from './logic/tasks';
import { today } from './logic/dates';
import { Bacheca } from './pages/Bacheca';
import { Spesa } from './pages/Spesa';
import { Menu } from './pages/Menu';
import { Soldi } from './pages/Soldi';
import { Note } from './pages/Note';
import { Messaggi } from './pages/Messaggi';
import { Impostazioni } from './pages/Impostazioni';
import { Benvenuto } from './pages/Benvenuto';
import { Oggi } from './pages/Oggi';
import { Altro } from './pages/Altro';
import { Assistenza } from './pages/Assistenza';
import { Calendario } from './pages/Calendario';
import { openProposals, waitingFor } from './logic/proposals';

// Le prime 6 stanno nella barra; le altre si aprono da «Altro» (che resta evidenziato).
const PAGES: { id: string; label: Key; icon: string; el: () => React.JSX.Element; nav?: boolean }[] = [
  { id: 'oggi', label: 'nav_today', icon: '🏠', el: Oggi, nav: true },
  { id: 'compiti', label: 'nav_tasks', icon: '✅', el: Bacheca, nav: true },
  { id: 'spesa', label: 'nav_shopping', icon: '🛒', el: Spesa, nav: true },
  { id: 'menu', label: 'nav_menu', icon: '🍽', el: Menu, nav: true },
  { id: 'soldi', label: 'nav_money', icon: '💶', el: Soldi, nav: true },
  { id: 'altro', label: 'nav_more', icon: '☰', el: Altro, nav: true },
  { id: 'calendario', label: 'nav_calendar', icon: '📅', el: Calendario },
  { id: 'note', label: 'nav_notes', icon: '🗒', el: Note },
  { id: 'chat', label: 'nav_chat', icon: '💬', el: Messaggi },
  { id: 'assistenza', label: 'nav_support', icon: '🛟', el: Assistenza },
  { id: 'impostazioni', label: 'nav_settings', icon: '⚙️', el: Impostazioni },
];

const fromHash = () => PAGES.find((p) => p.id === location.hash.replace('#/', ''))?.id ?? 'oggi';
const NOTIFIED_KEY = 'tuhogar:notified';

export default function App() {
  const { state, warning, dismissWarning } = useStore();
  const { t, lang } = useI18n();
  const [page, setPage] = useState(fromHash);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    applyTheme(state.settings.hue, state.settings.mode);
    // Piccola attesa: mentre si trascina la ruota non ridisegno l'icona a ogni grado.
    const id = setTimeout(() => applyIcon(state.settings.hue, state.settings.mode), 250);
    return () => clearTimeout(id);
  }, [state.settings.hue, state.settings.mode]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onHash = () => setPage(fromHash());
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Promemoria: una notifica al giorno con i compiti di oggi e in ritardo.
  useEffect(() => {
    if (!state.settings.notifications || !('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if (localStorage.getItem(NOTIFIED_KEY) === today()) return;
      const { overdue, todayList } = dueSoon(state.tasks);
      if (overdue.length + todayList.length === 0) return;
      const body = [...overdue, ...todayList]
        .slice(0, 4)
        .map((x) => `• ${x.title}`)
        .join('\n');
      new Notification(t('notif_title', { a: todayList.length, b: overdue.length }), { body, icon: `${import.meta.env.BASE_URL}icon.svg` });
      localStorage.setItem(NOTIFIED_KEY, today());
    } catch {
      /* il browser può bloccare le notifiche: l'avviso resta comunque nella bacheca */
    }
  }, [state.settings.notifications, state.tasks, t]);

  if (!state.settings.onboarded) return <Benvenuto />;

  const current = PAGES.find((p) => p.id === page)!;
  const Current = current.el;
  const navActive = current.nav ? current.id : 'altro';
  // Proposte di spesa che aspettano il mio «Accetto»: avviso in alto su tutte le pagine.
  const toApprove = openProposals(state).filter((p) => waitingFor(state, p).includes(state.settings.meId));
  const approveHref = toApprove.some((p) => (p.kind ?? 'shopping') === 'shopping') ? '#/spesa' : '#/menu';

  return (
    <div className="app">
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 512 512" width="22" height="22">
              <path d="M256 108 96 236h44v168h232V236h44z" fill="currentColor" />
              <path d="M216 404V300h80v104" fill="var(--accent)" />
            </svg>
          </span>
          <div>
            <strong>TuHogar</strong>
            <span className="muted small block">{state.settings.householdName}</span>
          </div>
        </div>
        <h1 className="page-title">{t(current.label)}</h1>
      </header>
      {!online && (
        <p className="offline" role="status">
          {t('offline')}
        </p>
      )}
      {warning && (
        <p className="warning" role="alert">
          {t(warning)}{' '}
          <button className="btn ghost small" onClick={dismissWarning}>
            {t('ok')}
          </button>
        </p>
      )}
      {toApprove.length > 0 && page !== 'oggi' && page !== 'spesa' && page !== 'menu' && (
        <a className="approve-strip" href={approveHref} role="status">
          🔔 {toApprove.some((p) => (p.kind ?? 'shopping') === 'shopping') ? t('prop_title') : t('menu_prop_title')} ({toApprove.length}) →
        </a>
      )}
      <nav className="nav" aria-label={t('nav_aria')}>
        {PAGES.filter((p) => p.nav).map((p) => (
          <a key={p.id} href={`#/${p.id}`} className={navActive === p.id ? 'active' : ''} aria-current={page === p.id ? 'page' : undefined}>
            <span aria-hidden="true">{p.icon}</span>
            <span className="nav-label">{t(p.label)}</span>
          </a>
        ))}
      </nav>
      <main id="main" tabIndex={-1}>
        <Current />
      </main>
    </div>
  );
}
