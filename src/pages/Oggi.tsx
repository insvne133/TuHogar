import { useState } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import { newId } from '../logic/id';
import { completeTask, dueSoon, isNewFromOthers } from '../logic/tasks';
import { balances, settle } from '../logic/money';
import { openProposals } from '../logic/proposals';
import { ProposalCard, ProposalEditor } from '../components/Proposals';
import { Translated } from '../components/Translated';
import { Avatar, Empty, Section } from '../components/ui';
import emptyTasks from '../assets/empty-tasks.webp';
import emptyChat from '../assets/empty-chat.webp';

/** Pagina iniziale: quello che conta oggi, in una schermata. */
export function Oggi() {
  const { state, update } = useStore();
  const { t, money } = useI18n();
  const { members, byId, name } = useMembers();
  const [proposing, setProposing] = useState(false);
  const me = state.settings.meId;
  const proposals = openProposals(state);
  const { overdue, todayList } = dueSoon(state.tasks);
  const due = [...overdue, ...todayList];
  const fresh = state.tasks.filter((x) => !x.completedAt && isNewFromOthers(x, me) && !due.includes(x));
  const payments = settle(balances(state.transactions, members.map((m) => m.id)));
  const lastMsgs = state.messages.slice(-3);
  const myName = byId.get(me)?.name ?? '';

  const complete = (id: string) => update((s) => ({ ...s, tasks: completeTask(s.tasks, id, s.settings.meId, s.members.map((m) => m.id), newId) }));

  return (
    <div className="page">
      <header className="hello">
        <h2>{t('hello', { name: myName })}</h2>
        <p className="muted">{state.settings.householdName}</p>
      </header>

      {proposals.length > 0 ? (
        proposals.map((p) => <ProposalCard key={p.id} proposal={p} compact />)
      ) : (
        <button className="btn ghost wide" onClick={() => setProposing(true)}>
          {t('prop_new')}
        </button>
      )}

      <Section
        title={t('today_tasks')}
        action={
          <a className="btn text small" href="#/compiti">
            {t('see_all')} →
          </a>
        }
      >
        {due.length === 0 && fresh.length === 0 ? (
          <Empty icon="🌿" img={emptyTasks}>
            {t('today_none')}
          </Empty>
        ) : (
          <ul className="list">
            {[...due, ...fresh].map((task) => {
              const who = task.assignee ? byId.get(task.assignee) : null;
              return (
                <li key={task.id} className="card task">
                  <button className="check-btn" onClick={() => complete(task.id)} aria-label={t('mark_done', { x: task.title })} />
                  <div className="grow">
                    <span className="strong">
                      <Translated text={task.title} from={task.lang} />
                    </span>
                    <div className="meta">
                      {overdue.includes(task) && <span className="tag late">{t('banner_late', { n: 1 })}</span>}
                      {isNewFromOthers(task, me) && <span className="tag new">{t('new_from', { x: name(task.createdBy ?? null) })}</span>}
                      {who && (
                        <span className="tag who">
                          <Avatar name={who.name} hue={who.hue} /> {who.name}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {payments.length > 0 && (
        <Section
          title={t('who_owes')}
          action={
            <a className="btn text small" href="#/soldi">
              {t('see_all')} →
            </a>
          }
        >
          <ul className="list">
            {payments.map((p) => (
              <li key={`${p.from}-${p.to}`} className="card item">
                💶 {t('owes', { a: name(p.from), x: money(p.amount), b: name(p.to) })}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        title={t('latest_msgs')}
        action={
          <a className="btn text small" href="#/chat">
            {t('see_all')} →
          </a>
        }
      >
        {lastMsgs.length === 0 ? (
          <Empty icon="💬" img={emptyChat}>
            {t('empty_chat')}
          </Empty>
        ) : (
          <ul className="list">
            {lastMsgs.map((m) => {
              const who = byId.get(m.authorId);
              return (
                <li key={m.id} className="card item">
                  <Avatar name={who?.name ?? '?'} hue={who?.hue ?? 0} />
                  <span className="grow">
                    <span className="small strong block">{who?.name || t('exMember')}</span>
                    <Translated text={m.text} from={m.lang} />
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
      <ProposalEditor open={proposing} onClose={() => setProposing(false)} />
    </div>
  );
}
