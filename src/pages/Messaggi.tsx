import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import { newId } from '../logic/id';
import { Avatar, Empty, ErrorText } from '../components/ui';
import emptyChat from '../assets/empty-chat.webp';
import { Translated } from '../components/Translated';

const MAX = 1000;

export function Messaggi() {
  const { state, update, sync } = useStore();
  const { t, date } = useI18n();
  const { members, byId } = useMembers();
  const [text, setText] = useState('');
  const [author, setAuthor] = useState(state.settings.meId);
  const [error, setError] = useState<Key | null>(null);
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

  const items = state.messages.map((m, i) => ({ m, showDay: i === 0 || state.messages[i - 1].at.slice(0, 10) !== m.at.slice(0, 10) }));

  return (
    <div className="page chat-page">
      <p className="notice small">{sync.inviteCode ? t('chat_shared') : t('chat_local')}</p>
      <div className="chat" aria-live="polite">
        {items.length === 0 ? (
          <Empty icon="💬" img={emptyChat}>
            {t('empty_chat')}
          </Empty>
        ) : (
          items.map(({ m, showDay }) => {
            const who = byId.get(m.authorId);
            const mine = m.authorId === state.settings.meId;
            return (
              <div key={m.id}>
                {showDay && <p className="day-sep">{date(m.at.slice(0, 10))}</p>}
                <div className={`bubble-row${mine ? ' mine' : ''}`}>
                  {!mine && <Avatar name={who?.name ?? '?'} hue={who?.hue ?? 0} />}
                  <div className="bubble">
                    {!mine && <span className="small strong">{who?.name || t('exMember')}</span>}
                    <p>{mine ? m.text : <Translated text={m.text} from={m.lang} />}</p>
                    <span className="time">{new Date(m.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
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
