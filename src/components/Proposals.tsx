import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import type { Proposal, ProposalItem } from '../types';
import { newId } from '../logic/id';
import { parseAmount } from '../logic/money';
import { approve, approvedBy, propose, revise, waitingFor, withdraw } from '../logic/proposals';
import { Avatar, ErrorText, Modal } from './ui';
import { Translated } from './Translated';

const toText = (items: ProposalItem[]) => items.map((i) => (i.qty ? `${i.name} | ${i.qty}` : i.name)).join('\n');
const fromText = (s: string): ProposalItem[] =>
  s
    .split('\n')
    .map((l) => {
      const [name, qty = ''] = l.split('|');
      return { name: name.trim(), qty: qty.trim() };
    })
    .filter((i) => i.name);

/** Finestra per proporre una spesa nuova o modificare quella esistente. */
export function ProposalEditor({ proposal, open, onClose }: { proposal?: Proposal; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Modal open={open} title={proposal ? t('modal_revise') : t('modal_propose')} onClose={onClose} closeLabel={t('close')}>
      <EditorForm proposal={proposal} onDone={onClose} />
    </Modal>
  );
}

function EditorForm({ proposal, onDone }: { proposal?: Proposal; onDone: () => void }) {
  const { state, update } = useStore();
  const { t, lang, money } = useI18n();
  const [items, setItems] = useState(proposal ? toText(proposal.items) : '');
  const [estimate, setEstimate] = useState(proposal?.estimate ? (proposal.estimate / 100).toFixed(2).replace('.', ',') : '');
  const [note, setNote] = useState(proposal?.note ?? '');
  const [error, setError] = useState<Key | null>(null);
  const listNow = state.shopping.filter((s) => !s.checked);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const list = fromText(items);
    if (list.length === 0) return setError('e_prop_empty');
    let cents: number | null = null;
    if (estimate.trim()) {
      const parsed = parseAmount(estimate);
      if ('error' in parsed) return setError(parsed.error);
      cents = parsed.cents;
    }
    const me = state.settings.meId;
    const input = { items: list, estimate: cents, note };
    update((s) => (proposal ? revise(s, proposal.id, input, me, lang) : propose(s, input, me, lang, newId)));
    onDone();
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>
        {t('prop_items')}
        <textarea rows={7} value={items} onChange={(e) => { setItems(e.target.value); setError(null); }} placeholder={t('r_ings_ph')} />
      </label>
      {!proposal && listNow.length > 0 && (
        <button type="button" className="btn ghost small" onClick={() => setItems(toText(listNow.map((s) => ({ name: s.name, qty: s.qty }))))}>
          {t('prop_from_list')} ({listNow.length})
        </button>
      )}
      <label>
        {t('prop_estimate_label')}
        <input inputMode="decimal" value={estimate} onChange={(e) => { setEstimate(e.target.value); setError(null); }} placeholder={money(0)} />
      </label>
      <label>
        {t('prop_note')}
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
      </label>
      <ErrorText>{error && t(error)}</ErrorText>
      <button className="btn primary" type="submit">
        {proposal ? t('prop_resend') : t('prop_send')}
      </button>
    </form>
  );
}

/** Commenti su una proposta o su una ricetta (targetId). */
export function Comments({ targetId }: { targetId: string }) {
  const { state, update } = useStore();
  const { t, lang } = useI18n();
  const { byId } = useMembers();
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const list = state.comments.filter((c) => c.proposalId === targetId);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return setError(true);
    update((s) => ({ ...s, comments: [...s.comments, { id: newId(), proposalId: targetId, authorId: s.settings.meId, text: body.slice(0, 500), lang, at: new Date().toISOString() }] }));
    setText('');
    setError(false);
  };

  return (
    <div className="comments">
      {list.length === 0 ? (
        <p className="muted small">{t('no_comments')}</p>
      ) : (
        <ul className="list">
          {list.map((c) => {
            const who = byId.get(c.authorId);
            return (
              <li key={c.id} className="comment">
                <Avatar name={who?.name ?? '?'} hue={who?.hue ?? 0} />
                <div className="comment-body">
                  <span className="small strong">{who?.name || t('exMember')}</span>
                  <p>
                    <Translated text={c.text} from={c.lang} />
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <form className="comment-form" onSubmit={send} noValidate>
        <input aria-label={t('comment_ph')} value={text} onChange={(e) => { setText(e.target.value); setError(false); }} placeholder={t('comment_ph')} maxLength={500} />
        <button className="btn ghost small" type="submit">
          {t('comment_send')}
        </button>
      </form>
      <ErrorText>{error && t('e_comment_empty')}</ErrorText>
    </div>
  );
}

/** Card della proposta: in alto in Oggi e in Spesa, con Accetto / Modifico e i commenti. */
export function ProposalCard({ proposal, compact = false, onEdit }: { proposal: Proposal; compact?: boolean; onEdit?: () => void }) {
  const { state, update } = useStore();
  const { t, money, date } = useI18n();
  const { byId, name } = useMembers();
  const [editing, setEditing] = useState(false);
  const [showComments, setShowComments] = useState(!compact);
  const me = state.settings.meId;
  const ok = approvedBy(state, proposal);
  const missing = waitingFor(state, proposal);
  const iAccepted = ok.includes(me);
  const nComments = state.comments.filter((c) => c.proposalId === proposal.id).length;
  const isMenu = (proposal.kind ?? 'shopping') === 'menu';
  const shown = compact ? proposal.items.slice(0, 4) : proposal.items;
  const menu = proposal.menu ?? [];
  const menuShown = compact ? menu.slice(0, 4) : menu;
  const recipeName = (id: string) => state.recipes.find((r) => r.id === id);

  return (
    <article className="card proposal" aria-label={t('prop_title')}>
      <header className="proposal-head">
        <span className="proposal-icon" aria-hidden="true">
          {isMenu ? '🍽' : '🛒'}
        </span>
        <div className="grow">
          <h3>{isMenu ? t('menu_prop_title') : t('prop_title')}</h3>
          <p className="muted small">
            {proposal.editedBy ? t('prop_edited_by', { x: name(proposal.editedBy) }) : t('prop_by', { x: name(proposal.createdBy) })}
          </p>
        </div>
      </header>

      {isMenu ? (
        <ul className="menu-choices">
          {menuShown.map((c) => {
            const r = recipeName(c.recipeId);
            return (
              <li key={`${c.date}|${c.meal}`}>
                <span className="muted small">
                  {date(c.date)} · {t(`meal_${c.meal}`)}
                </span>
                <strong>{r ? <Translated text={r.name} from={r.lang} /> : '—'}</strong>
              </li>
            );
          })}
          {menuShown.length < menu.length && <li className="muted">+ {menu.length - menuShown.length}</li>}
        </ul>
      ) : (
      <ul className="proposal-items">
        {shown.map((i, k) => (
          <li key={k}>
            <Translated text={i.name} from={proposal.lang} /> {i.qty && <span className="muted">· {i.qty}</span>}
          </li>
        ))}
        {shown.length < proposal.items.length && <li className="muted">+ {proposal.items.length - shown.length}</li>}
      </ul>
      )}
      {proposal.note && (
        <p className="small proposal-note">
          <Translated text={proposal.note} from={proposal.lang} />
        </p>
      )}
      {proposal.estimate !== null && <p className="strong">{t('prop_estimate', { x: money(proposal.estimate) })}</p>}

      <div className="approvals">
        <span className="avatars">
          {ok.map((id) => {
            const m = byId.get(id);
            return m ? <Avatar key={id} name={m.name} hue={m.hue} /> : null;
          })}
        </span>
        <span className="small">
          {t('prop_waiting', { a: ok.length, b: state.members.length })}
          {missing.length > 0 && ` · ${t('prop_waiting_for', { list: missing.map((id) => name(id)).join(', ') })}`}
        </span>
      </div>

      <div className="btn-row">
        {iAccepted ? (
          <span className="tag ok big">{t('prop_you_accepted')}</span>
        ) : (
          <button className="btn primary" onClick={() => update((s) => approve(s, proposal.id, me))}>
            ✓ {t('prop_accept')}
          </button>
        )}
        <button className="btn ghost" onClick={() => (onEdit ? onEdit() : setEditing(true))}>
          ✎ {t('prop_edit')}
        </button>
        <button className="btn ghost" aria-expanded={showComments} onClick={() => setShowComments((v) => !v)}>
          💬 {t('comments_n', { n: nComments })}
        </button>
        {proposal.createdBy === me && (
          <button className="btn text" onClick={() => confirm(t('confirm_withdraw')) && update((s) => withdraw(s, proposal.id))}>
            {t('prop_withdraw')}
          </button>
        )}
      </div>
      {showComments && <Comments targetId={proposal.id} />}
      {!onEdit && <ProposalEditor proposal={proposal} open={editing} onClose={() => setEditing(false)} />}
    </article>
  );
}
