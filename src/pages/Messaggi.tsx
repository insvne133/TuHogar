import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import { googleTranslateUrl, langName, translateText, type Key } from '../i18n';
import type { Message } from '../types';
import { newId } from '../logic/id';
import { Avatar, Empty, ErrorText } from '../components/ui';

const MAX = 1000;

type TrState = { status: 'loading' } | { status: 'fallback' } | { status: 'done'; text: string; showOriginal: boolean };

export function Messaggi() {
  const { state, update, sync } = useStore();
  const { t, lang, date } = useI18n();
  const { members, byId } = useMembers();
  const [text, setText] = useState('');
  const [author, setAuthor] = useState(state.settings.meId);
  const [error, setError] = useState<Key | null>(null);
  const [tr, setTr] = useState<Record<string, TrState>>({});
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Graffe necessarie: nei browser recenti scrollIntoView restituisce una Promise, che React scambierebbe per la pulizia.
    end.current?.scrollIntoView({ block: 'end' });
  }, [state.messages.length]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return setError('e_msg_empty');
    if (body.length > MAX) return setError('e_msg_long');
    // In una casa condivisa ogni telefono scrive solo a nome della sua persona.
    const who = byId.get(sync.inviteCode ? state.settings.meId : author);
    if (!who) return setError('e_who');
    update((s) => ({ ...s, messages: [...s.messages, { id: newId(), authorId: who.id, text: body, lang: who.lang, at: new Date().toISOString() }] }));
    setText('');
    setError(null);
  };

  const translate = async (m: Message) => {
    const cur = tr[m.id];
    if (cur?.status === 'done') {
      setTr({ ...tr, [m.id]: { ...cur, showOriginal: !cur.showOriginal } });
      return;
    }
    setTr((x) => ({ ...x, [m.id]: { status: 'loading' } }));
    const out = await translateText(m.text, m.lang, lang);
    if (out) {
      setTr((x) => ({ ...x, [m.id]: { status: 'done', text: out, showOriginal: false } }));
      return;
    }
    // Il browser non ha un traduttore integrato (o non risponde): offro il link a Google Traduttore.
    setTr((x) => ({ ...x, [m.id]: { status: 'fallback' } }));
  };

  const items = state.messages.map((m, i) => ({ m, showDay: i === 0 || state.messages[i - 1].at.slice(0, 10) !== m.at.slice(0, 10) }));

  return (
    <div className="page chat-page">
      <p className="notice small">{sync.inviteCode ? t('chat_shared') : t('chat_local')}</p>
      <div className="chat" aria-live="polite">
        {items.length === 0 ? (
          <Empty icon="💬">{t('empty_chat')}</Empty>
        ) : (
          items.map(({ m, showDay }) => {
            const who = byId.get(m.authorId);
            const mine = m.authorId === state.settings.meId;
            const foreign = m.lang !== lang;
            const st = tr[m.id];
            const shown = st?.status === 'done' && !st.showOriginal ? st.text : m.text;
            return (
              <div key={m.id}>
                {showDay && <p className="day-sep">{date(m.at.slice(0, 10))}</p>}
                <div className={`bubble-row${mine ? ' mine' : ''}`}>
                  {!mine && <Avatar name={who?.name ?? '?'} hue={who?.hue ?? 0} />}
                  <div className="bubble">
                    {!mine && <span className="small strong">{who?.name || t('exMember')}</span>}
                    <p lang={st?.status === 'done' && !st.showOriginal ? lang : m.lang}>{shown}</p>
                    <span className="bubble-foot">
                      {foreign && !mine && st?.status === 'fallback' && (
                        <a className="tr-btn" href={googleTranslateUrl(m.text, m.lang, lang)} target="_blank" rel="noreferrer" title={t('translate_fallback')}>
                          🌐 Google Translate ↗
                        </a>
                      )}
                      {foreign && !mine && st?.status !== 'fallback' && (
                        <button className="tr-btn" onClick={() => translate(m)} disabled={st?.status === 'loading'}>
                          {st?.status === 'loading' ? t('translating') : st?.status === 'done' && !st.showOriginal ? t('show_original') : `🌐 ${t('translate')}`}
                        </button>
                      )}
                      {foreign && <span className="time">{t('written_in', { l: langName(m.lang) })} · </span>}
                      <span className="time">{new Date(m.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={end} />
      </div>
      <form className="chat-form" onSubmit={send} noValidate>
        {members.length > 1 && !sync.inviteCode && (
          <select aria-label={t('who_writes')} value={author} onChange={(e) => setAuthor(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
        <input aria-label={t('message')} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('ph_message')} maxLength={MAX + 50} />
        <button className="btn primary" type="submit">
          {t('send')}
        </button>
      </form>
      <ErrorText>{error && t(error, { n: MAX })}</ErrorText>
    </div>
  );
}
