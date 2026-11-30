import { useState } from 'react';
import { useStore } from '../store';
import { useI18n } from '../hooks';
import type { Note as NoteT } from '../types';
import { newId } from '../logic/id';
import { Empty, ErrorText, Modal, Section } from '../components/ui';
import { Translated } from '../components/Translated';

export function Note() {
  const { state, update } = useStore();
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<NoteT | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState(false);

  const open = (n: NoteT | null) => {
    const note = n ?? { id: '', title: '', body: '', pinned: false, updatedAt: '' };
    setEditing(note);
    setTitle(note.title);
    setBody(note.body);
    setError(false);
  };

  const save = () => {
    if (!title.trim() && !body.trim()) return setError(true);
    const now = new Date().toISOString();
    update((s) => {
      if (editing?.id) return { ...s, notes: s.notes.map((n) => (n.id === editing.id ? { ...n, title: title.trim(), body, updatedAt: now } : n)) };
      return { ...s, notes: [...s.notes, { id: newId(), title: title.trim(), body, pinned: false, updatedAt: now, lang }] };
    });
    setEditing(null);
  };

  const q = query.trim().toLowerCase();
  const notes = state.notes
    .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="page">
      <Section
        title={t('notes_title')}
        action={
          <button className="btn primary" onClick={() => open(null)}>
            {t('new_note')}
          </button>
        }
      >
        <input className="search" type="search" aria-label={t('search_notes')} placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        {notes.length === 0 ? (
          <Empty icon="🗒">{q ? t('notes_none_found') : t('empty_notes')}</Empty>
        ) : (
          <ul className="grid">
            {notes.map((n) => (
              <li key={n.id} className="card note">
                <button className="note-open" onClick={() => open(n)}>
                  <strong>{n.title ? <Translated text={n.title} from={n.lang} /> : t('untitled')}</strong>
                  <span className="muted small clamp">
                    <Translated text={n.body} from={n.lang} />
                  </span>
                </button>
                <div className="actions">
                  <button
                    className="icon-btn"
                    aria-pressed={n.pinned}
                    aria-label={n.pinned ? t('unpin') : t('pin')}
                    title={n.pinned ? t('unpin') : t('pin')}
                    onClick={() => update((s) => ({ ...s, notes: s.notes.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)) }))}
                  >
                    {n.pinned ? '📌' : '📍'}
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={t('delete_x', { x: n.title || t('untitled') })}
                    onClick={() => confirm(t('confirm_del_note')) && update((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== n.id) }))}
                  >
                    🗑
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Modal open={editing !== null} title={editing?.id ? t('modal_edit_note') : t('modal_new_note')} onClose={() => setEditing(null)} closeLabel={t('close')}>
        <div className="form">
          <label>
            {t('n_title')}
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} autoFocus />
          </label>
          <label>
            {t('n_body')}
            <textarea rows={10} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <ErrorText>{error && t('e_note_empty')}</ErrorText>
          <button className="btn primary" onClick={save}>
            {t('save')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
