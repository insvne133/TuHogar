import { useI18n } from '../hooks';
import type { Key } from '../i18n';

const LINKS: { href: string; icon: string; label: Key }[] = [
  { href: '#/calendario', icon: '📅', label: 'nav_calendar' },
  { href: '#/note', icon: '🗒', label: 'nav_notes' },
  { href: '#/chat', icon: '💬', label: 'nav_chat' },
  { href: '#/assistenza', icon: '🛟', label: 'nav_support' },
  { href: '#/impostazioni', icon: '⚙️', label: 'nav_settings' },
];

export function Altro() {
  const { t } = useI18n();
  return (
    <div className="page">
      <ul className="more-grid">
        {LINKS.map((l) => (
          <li key={l.href}>
            <a className="card more-link" href={l.href}>
              <span aria-hidden="true">{l.icon}</span>
              {t(l.label)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
