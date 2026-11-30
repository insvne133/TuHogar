import { useI18n } from '../hooks';
import { langName, type Key } from '../i18n';
import { Section } from '../components/ui';

/** Indirizzo dell'assistenza (scelto dal proprietario dell'app). */
export const SUPPORT_EMAIL = 'insvne133@icloud.com';
const VERSION = '0.2.0';

const FAQ: [Key, Key][] = [
  ['faq1_q', 'faq1_a'],
  ['faq2_q', 'faq2_a'],
  ['faq3_q', 'faq3_a'],
  ['faq4_q', 'faq4_a'],
];

export function Assistenza() {
  const { t, lang } = useI18n();
  const info = t('support_info', { v: VERSION, l: langName(lang) });
  // Apre l'app di posta del telefono con destinatario, oggetto e un inizio di messaggio già scritti.
  const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('support_subject'))}&body=${encodeURIComponent(`${t('support_body')}\n\n— ${info}`)}`;

  return (
    <div className="page">
      <section className="card support">
        <span className="support-icon" aria-hidden="true">
          🛟
        </span>
        <p>{t('support_text')}</p>
        <a className="btn primary wide" href={href}>
          {t('support_btn')}
        </a>
        <p className="muted small">
          {SUPPORT_EMAIL} · {info}
        </p>
      </section>

      <Section title={t('faq_title')}>
        {FAQ.map(([q, a]) => (
          <details key={q} className="card faq">
            <summary>{t(q)}</summary>
            <p className="muted">{t(a)}</p>
          </details>
        ))}
      </Section>
    </div>
  );
}
