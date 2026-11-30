import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import type { Repeat, Task } from '../types';
import { newId } from '../logic/id';
import { completeTask, dueSoon, isNewFromOthers, sortActive } from '../logic/tasks';
import { Translated } from '../components/Translated';
import { daysBetween, isValidDate, today } from '../logic/dates';
import { googleCalendarLink } from '../logic/ics';
import { Avatar, Chip, Empty, ErrorText, Modal, Section } from '../components/ui';
import emptyTasks from '../assets/empty-tasks.webp';

const REPEATS: Repeat[] = ['none', 'daily', 'weekly', 'monthly'];
const repeatKey = (r: Repeat) => `repeat_${r}` as Key;
type TaskData = Omit<Task, 'id' | 'createdAt' | 'completedAt' | 'completedBy'>;

function TaskForm({ initial, onSave }: { initial?: Task; onSave: (t: TaskData) => void }) {
  const { t } = useI18n();
  const { members } = useMembers();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [due, setDue] = useState(initial?.due ?? '');
  const [repeat, setRepeat] = useState<Repeat>(initial?.repeat ?? 'none');
  const [rotate, setRotate] = useState(initial?.rotate ?? false);
  const [assignee, setAssignee] = useState(initial?.assignee ?? '');
  const [error, setError] = useState<Key | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('e_title_empty');
    if (title.trim().length > 120) return setError('e_title_long');
    if (due && !isValidDate(due)) return setError('e_date');
    if (repeat !== 'none' && !due) return setError('e_repeat_no_date');
    if (repeat !== 'none' && rotate && members.length < 2) return setError('e_rotate_members');
    onSave({ title: title.trim(), notes: notes.trim(), due: due || null, repeat, rotate: repeat !== 'none' && rotate, assignee: assignee || null });
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>
        {t('f_what')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('f_what_ph')} autoFocus maxLength={140} />
      </label>
      <label>
        {t('f_notes')}
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </label>
      <div className="row2">
        <label>
          {t('f_date')}
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label>
          {t('f_repeat')}
          <select value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
            {REPEATS.map((r) => (
              <option key={r} value={r}>
                {t(repeatKey(r))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        {t('f_who')}
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">{t('anyone')}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      {repeat !== 'none' && (
        <label className="check">
          <input type="checkbox" checked={rotate} onChange={(e) => setRotate(e.target.checked)} />
          {t('f_rotate')}
        </label>
      )}
      <ErrorText>{error && t(error)}</ErrorText>
      <button className="btn primary" type="submit">
        {t('save')}
      </button>
    </form>
  );
}

export function Bacheca() {
  const { state, update } = useStore();
  const { t, date, lang } = useI18n();
  const { byId, name } = useMembers();
  const [tab, setTab] = useState<'attivi' | 'completati'>('attivi');
  const [filter, setFilter] = useState<'tutti' | 'miei'>('tutti');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);

  const me = state.settings.meId;
  const allActive = state.tasks.filter((x) => !x.completedAt);
  const active = sortActive(allActive.filter((x) => filter === 'tutti' || x.assignee === me || !x.assignee));
  const done = state.tasks.filter((x) => x.completedAt).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const { overdue, todayList } = dueSoon(state.tasks);

  const dueLabel = (due: string | null) => {
    if (!due) return null;
    const d = daysBetween(today(), due);
    if (d < 0) return { text: t('late_days', { n: -d }), cls: 'late' };
    if (d === 0) return { text: t('today'), cls: 'today' };
    if (d === 1) return { text: t('tomorrow'), cls: '' };
    return { text: date(due), cls: '' };
  };

  const save = (data: TaskData) => {
    update((s) => {
      if (editing && editing !== 'new') return { ...s, tasks: s.tasks.map((x) => (x.id === editing.id ? { ...x, ...data } : x)) };
      return { ...s, tasks: [...s.tasks, { ...data, id: newId(), createdAt: new Date().toISOString(), completedAt: null, completedBy: null, createdBy: s.settings.meId, lang }] };
    });
    setEditing(null);
  };

  const complete = (id: string) => update((s) => ({ ...s, tasks: completeTask(s.tasks, id, s.settings.meId, s.members.map((m) => m.id), newId) }));
  const remove = (task: Task) => {
    if (confirm(t('confirm_delete', { x: task.title }))) update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== task.id) }));
  };
  const restore = (id: string) => update((s) => ({ ...s, tasks: s.tasks.map((x) => (x.id === id ? { ...x, completedAt: null, completedBy: null } : x)) }));
  const clearDone = () => {
    if (confirm(t('confirm_clear', { n: done.length }))) update((s) => ({ ...s, tasks: s.tasks.filter((x) => !x.completedAt) }));
  };

  return (
    <div className="page">
      {(overdue.length > 0 || todayList.length > 0) && (
        <div className="banner" role="status">
          {overdue.length > 0 && <strong>{t('banner_late', { n: overdue.length })} · </strong>}
          {t('banner_today', { n: todayList.length })}
        </div>
      )}

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'attivi'} className={tab === 'attivi' ? 'active' : ''} onClick={() => setTab('attivi')}>
          {t('tab_todo', { n: allActive.length })}
        </button>
        <button role="tab" aria-selected={tab === 'completati'} className={tab === 'completati' ? 'active' : ''} onClick={() => setTab('completati')}>
          {t('tab_done', { n: done.length })}
        </button>
      </div>

      {tab === 'attivi' ? (
        <Section
          title={t('board')}
          action={
            <button className="btn primary" onClick={() => setEditing('new')}>
              {t('new_task')}
            </button>
          }
        >
          <div className="chips">
            <Chip active={filter === 'tutti'} onClick={() => setFilter('tutti')}>
              {t('everyone')}
            </Chip>
            <Chip active={filter === 'miei'} onClick={() => setFilter('miei')}>
              {t('mine')}
            </Chip>
          </div>
          {active.length === 0 ? (
            <Empty icon="🎉" img={emptyTasks}>
              {t('empty_todo')}
            </Empty>
          ) : (
            <ul className="list">
              {active.map((task) => {
                const dl = dueLabel(task.due);
                const who = task.assignee ? byId.get(task.assignee) : null;
                const gcal = googleCalendarLink(task);
                return (
                  <li key={task.id} className="card task">
                    <button className="check-btn" onClick={() => complete(task.id)} aria-label={t('mark_done', { x: task.title })} title={t('mark_done', { x: task.title })} />
                    <div className="grow">
                      <button className="link-title" onClick={() => setEditing(task)}>
                        <Translated text={task.title} from={task.lang} />
                      </button>
                      {task.notes && (
                        <p className="muted small">
                          <Translated text={task.notes} from={task.lang} />
                        </p>
                      )}
                      <div className="meta">
                        {isNewFromOthers(task, me) && <span className="tag new">{t('new_from', { x: name(task.createdBy ?? null) })}</span>}
                        {dl && <span className={`tag ${dl.cls}`}>{dl.text}</span>}
                        {task.repeat !== 'none' && (
                          <span className="tag">
                            ↻ {t(repeatKey(task.repeat))}
                            {task.rotate ? ` · ${t('rotating')}` : ''}
                          </span>
                        )}
                        {who && (
                          <span className="tag who">
                            <Avatar name={who.name} hue={who.hue} /> {who.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="actions">
                      {gcal && (
                        <a className="icon-btn" href={gcal} target="_blank" rel="noreferrer" aria-label={`${t('add_gcal')}: ${task.title}`} title={t('add_gcal')}>
                          📅
                        </a>
                      )}
                      <button className="icon-btn" onClick={() => remove(task)} aria-label={t('delete_x', { x: task.title })} title={t('delete')}>
                        🗑
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      ) : (
        <Section
          title={t('tab_done', { n: done.length })}
          action={
            done.length > 0 && (
              <button className="btn ghost" onClick={clearDone}>
                {t('clear')}
              </button>
            )
          }
        >
          {done.length === 0 ? (
            <Empty icon="📋">{t('empty_done')}</Empty>
          ) : (
            <ul className="list">
              {done.map((task) => (
                <li key={task.id} className="card task done">
                  <span className="done-mark" aria-hidden="true">
                    ✓
                  </span>
                  <div className="grow">
                    <span className="strike">{task.title}</span>
                    <p className="muted small">{t('done_by', { who: name(task.completedBy), date: date(task.completedAt!.slice(0, 10)) })}</p>
                  </div>
                  <div className="actions">
                    <button className="icon-btn" onClick={() => restore(task.id)} aria-label={`${t('restore')}: ${task.title}`} title={t('restore')}>
                      ↩
                    </button>
                    <button className="icon-btn" onClick={() => remove(task)} aria-label={t('delete_x', { x: task.title })} title={t('delete')}>
                      🗑
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? t('modal_new_task') : t('modal_edit_task')} onClose={() => setEditing(null)} closeLabel={t('close')}>
        <TaskForm initial={editing && editing !== 'new' ? editing : undefined} onSave={save} />
      </Modal>
    </div>
  );
}
