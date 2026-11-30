import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import type { CalEvent } from '../types';
import { newId } from '../logic/id';
import { addMonthKey, isValidDate, monthOf, parseDate, today } from '../logic/dates';
import { Avatar, Chip, Empty, ErrorText, Modal, Section } from '../components/ui';
import { Translated } from '../components/Translated';

function EventForm({ onSave }: { onSave: (e: Pick<CalEvent, 'title' | 'date' | 'time'>) => void }) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('');
  const [error, setError] = useState<Key | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('e_cal_title');
    if (!isValidDate(date)) return setError('e_date');
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return setError('e_date');
    onSave({ title: title.trim().slice(0, 120), date, time });
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>
        {t('cal_what')}
        <input value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} placeholder={t('cal_what_ph')} maxLength={120} />
      </label>
      <div className="row2">
        <label>
          {t('f_date')}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          {t('cal_time')}
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <ErrorText>{error && t(error)}</ErrorText>
      <button className="btn primary" type="submit">
        {t('save')}
      </button>
    </form>
  );
}

/** Calendario di casa: ognuno segna i suoi impegni e vede quelli degli altri. */
export function Calendario() {
  const { state, update } = useStore();
  const { t, lang, month: fmtMonth, locale } = useI18n();
  const { byId } = useMembers();
  const [month, setMonth] = useState(monthOf(today()));
  const [onlyMine, setOnlyMine] = useState(false);
  const [adding, setAdding] = useState(false);
  const me = state.settings.meId;

  const events = state.events
    .filter((e) => monthOf(e.date) === month && (!onlyMine || e.memberId === me))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '00:00').localeCompare(b.time || '00:00'));
  const byDay = new Map<string, CalEvent[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  // Griglia del mese (lunedì → domenica) con i pallini colorati di chi ha impegni.
  const first = parseDate(`${month}-01`);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const weekdays = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));

  const save = (data: Pick<CalEvent, 'title' | 'date' | 'time'>) => {
    update((s) => ({ ...s, events: [...s.events, { ...data, id: newId(), memberId: s.settings.meId, lang, createdAt: new Date().toISOString() }] }));
    setMonth(monthOf(data.date));
    setAdding(false);
  };

  const remove = (ev: CalEvent) => {
    if (confirm(t('confirm_del_event'))) update((s) => ({ ...s, events: s.events.filter((x) => x.id !== ev.id) }));
  };

  return (
    <div className="page">
      <Section
        title={fmtMonth(month)}
        action={
          <div className="btn-group">
            <button className="icon-btn" onClick={() => setMonth(addMonthKey(month, -1))} aria-label={t('prev_month')}>
              ‹
            </button>
            <button className="btn ghost small" onClick={() => setMonth(monthOf(today()))}>
              {t('today')}
            </button>
            <button className="icon-btn" onClick={() => setMonth(addMonthKey(month, 1))} aria-label={t('next_month')}>
              ›
            </button>
          </div>
        }
      >
        <p className="muted small">{t('cal_hint')}</p>
        <div className="cal-grid" role="grid" aria-label={fmtMonth(month)}>
          {weekdays.map((w, i) => (
            <span key={`w${i}`} className="cal-wd" aria-hidden="true">
              {w}
            </span>
          ))}
          {cells.map((d, i) =>
            d ? (
              <a key={d} href={`#ev-${d}`} className={`cal-day${d === today() ? ' is-today' : ''}${byDay.has(d) ? ' has' : ''}`} role="gridcell" aria-label={`${d}${byDay.has(d) ? ` · ${byDay.get(d)!.length}` : ''}`}>
                <span>{Number(d.slice(8))}</span>
                <span className="dots">
                  {[...new Set((byDay.get(d) ?? []).map((e) => e.memberId))].slice(0, 3).map((mid) => (
                    <i key={mid} style={{ background: `hsl(${byId.get(mid)?.hue ?? 0} 65% 55%)` }} />
                  ))}
                </span>
              </a>
            ) : (
              <span key={`e${i}`} />
            ),
          )}
        </div>
        <div className="chips">
          <Chip active={!onlyMine} onClick={() => setOnlyMine(false)}>
            {t('everyone')}
          </Chip>
          <Chip active={onlyMine} onClick={() => setOnlyMine(true)}>
            {t('cal_mine')}
          </Chip>
        </div>
        <button className="btn primary wide" onClick={() => setAdding(true)}>
          {t('cal_new')}
        </button>
      </Section>

      <Section title={t('cal_page')}>
        {events.length === 0 ? (
          <Empty icon="📅">{t('cal_empty')}</Empty>
        ) : (
          [...byDay].map(([d, list]) => (
            <div key={d} id={`ev-${d}`} className="cal-list-day">
              <h3>{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(parseDate(d))}</h3>
              <ul className="list">
                {list.map((ev) => {
                  const who = byId.get(ev.memberId);
                  return (
                    <li key={ev.id} className="card item">
                      <Avatar name={who?.name ?? '?'} hue={who?.hue ?? 0} />
                      <span className="grow">
                        <strong>
                          <Translated text={ev.title} from={ev.lang} />
                        </strong>
                        <span className="muted small block">
                          {who?.name || t('exMember')} · {ev.time || t('cal_all_day')}
                        </span>
                      </span>
                      {ev.memberId === me && (
                        <button className="icon-btn" onClick={() => remove(ev)} aria-label={t('delete_x', { x: ev.title })}>
                          🗑
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </Section>

      <Modal open={adding} title={t('modal_new_event')} onClose={() => setAdding(false)} closeLabel={t('close')}>
        <EventForm onSave={save} />
      </Modal>
    </div>
  );
}
