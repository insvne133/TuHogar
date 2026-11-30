import { useMemo, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useI18n, useMembers } from '../hooks';
import type { Key } from '../i18n';
import type { CategoryKey, MoneyType, Transaction } from '../types';
import { newId } from '../logic/id';
import { addMonthKey, isValidDate, monthOf, today } from '../logic/dates';
import { balances, monthTotals, parseAmount, settle } from '../logic/money';
import { Chip, Empty, ErrorText, Modal, Section } from '../components/ui';
import { Translated } from '../components/Translated';

const CATEGORIES: CategoryKey[] = ['rent', 'bills', 'food', 'home', 'fun', 'transport', 'salary', 'refund', 'other'];
const catKey = (c: CategoryKey) => `cat_${c}` as Key;
type TxData = Omit<Transaction, 'id' | 'recurringId'>;

function MoneyForm({ onSave }: { onSave: (t: TxData, monthly: boolean) => void }) {
  const { state } = useStore();
  const { t } = useI18n();
  const { members } = useMembers();
  const [type, setType] = useState<MoneyType>('uscita');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(today());
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryKey>('food');
  const [paidBy, setPaidBy] = useState(state.settings.meId);
  const [split, setSplit] = useState<string[]>(members.map((m) => m.id));
  const [monthly, setMonthly] = useState(false);
  const [error, setError] = useState<Key | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseAmount(amount);
    if ('error' in parsed) return setError(parsed.error);
    if (!isValidDate(day)) return setError('e_date');
    if (!description.trim()) return setError('e_desc');
    if (monthly && Number(day.slice(8)) > 28) return setError('e_day28');
    onSave({ type, amount: parsed.cents, date: day, description: description.trim(), category, paidBy: paidBy || null, split: type === 'uscita' && paidBy ? split : [] }, monthly);
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="chips">
        <Chip active={type === 'uscita'} onClick={() => { setType('uscita'); setCategory('food'); }}>
          {t('m_out')}
        </Chip>
        <Chip active={type === 'entrata'} onClick={() => { setType('entrata'); setCategory('salary'); }}>
          {t('m_in')}
        </Chip>
      </div>
      <div className="row2">
        <label>
          {t('amount')}
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" autoFocus />
        </label>
        <label>
          {t('f_date')}
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
      </div>
      <label>
        {t('description')}
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={80} />
      </label>
      <div className="row2">
        <label>
          {t('category')}
          <select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(catKey(c))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {type === 'uscita' ? t('who_paid') : t('who_got')}
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            <option value="">{t('common_fund')}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {type === 'uscita' && paidBy && members.length > 1 && (
        <fieldset className="split">
          <legend>{t('split_legend')}</legend>
          {members.map((m) => (
            <label key={m.id} className="check">
              <input type="checkbox" checked={split.includes(m.id)} onChange={(e) => setSplit(e.target.checked ? [...split, m.id] : split.filter((x) => x !== m.id))} />
              {m.name}
            </label>
          ))}
          <p className="hint">{t('split_hint')}</p>
        </fieldset>
      )}
      <label className="check">
        <input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} />
        {t('f_monthly')}
      </label>
      <ErrorText>{error && t(error)}</ErrorText>
      <button className="btn primary" type="submit">
        {t('save')}
      </button>
    </form>
  );
}

export function Soldi() {
  const { state, update } = useStore();
  const { t, date, month: fmtMonth, money, lang } = useI18n();
  const { members, name } = useMembers();
  const [month, setMonth] = useState(monthOf(today()));
  const [adding, setAdding] = useState(false);

  const totals = useMemo(() => monthTotals(state.transactions, month), [state.transactions, month]);
  const bal = useMemo(() => balances(state.transactions, members.map((m) => m.id)), [state.transactions, members]);
  const payments = settle(bal);
  const list = state.transactions.filter((x) => monthOf(x.date) === month).sort((a, b) => b.date.localeCompare(a.date));
  const maxCat = Math.max(1, ...totals.categories.map(([, v]) => v));

  const save = (input: TxData, monthly: boolean) => {
    const data = { ...input, lang };
    update((s) => {
      if (!monthly) return { ...s, transactions: [...s.transactions, { ...data, id: newId(), recurringId: null }] };
      const recId = newId();
      return {
        ...s,
        recurring: [
          ...s.recurring,
          { id: recId, type: data.type, amount: data.amount, description: data.description, category: data.category, day: Number(data.date.slice(8)), paidBy: data.paidBy, split: data.split, startMonth: monthOf(data.date), lastMonth: monthOf(data.date) },
        ],
        transactions: [...s.transactions, { ...data, id: newId(), recurringId: recId }],
      };
    });
    setMonth(monthOf(data.date));
    setAdding(false);
  };

  const remove = (tx: Transaction) => {
    if (confirm(t('confirm_del_mov', { x: tx.description, y: money(tx.amount) }))) update((s) => ({ ...s, transactions: s.transactions.filter((x) => x.id !== tx.id) }));
  };

  const stopRecurring = (id: string, label: string) => {
    if (confirm(t('confirm_stop', { x: label }))) update((s) => ({ ...s, recurring: s.recurring.filter((r) => r.id !== id) }));
  };

  const markPaid = (from: string, to: string, amount: number) => {
    if (!confirm(t('confirm_paid', { a: name(from), x: money(amount), b: name(to) }))) return;
    update((s) => ({
      ...s,
      transactions: [...s.transactions, { id: newId(), type: 'uscita', amount, date: today(), description: t('refund_to', { b: name(to) }), category: 'refund', paidBy: from, split: [to], recurringId: null }],
    }));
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
            <button className="icon-btn" onClick={() => setMonth(addMonthKey(month, 1))} aria-label={t('next_month')}>
              ›
            </button>
          </div>
        }
      >
        <div className="stats">
          <div className="card stat">
            <span className="muted small">{t('income')}</span>
            <strong className="pos">{money(totals.entrate)}</strong>
          </div>
          <div className="card stat">
            <span className="muted small">{t('expenses')}</span>
            <strong className="neg">{money(totals.uscite)}</strong>
          </div>
          <div className="card stat">
            <span className="muted small">{t('balance')}</span>
            <strong className={totals.saldo >= 0 ? 'pos' : 'neg'}>{money(totals.saldo)}</strong>
          </div>
        </div>
        <button className="btn primary wide" onClick={() => setAdding(true)}>
          {t('new_movement')}
        </button>
      </Section>

      <Section title={t('by_category')}>
        {totals.categories.length === 0 ? (
          <Empty icon="📊">{t('empty_cat')}</Empty>
        ) : (
          <ul className="bars" aria-label={t('chart_label')}>
            {totals.categories.map(([cat, v]) => (
              <li key={cat}>
                <span className="bar-label">{t(catKey(cat as CategoryKey))}</span>
                <span className="bar-track">
                  <span className="bar" style={{ width: `${(v / maxCat) * 100}%` }} />
                </span>
                <span className="bar-value">{money(v)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('who_owes')}>
        {payments.length === 0 ? (
          <Empty icon="🤝">{t('settled')}</Empty>
        ) : (
          <ul className="list">
            {payments.map((p) => (
              <li key={`${p.from}-${p.to}`} className="card item">
                <span className="grow">{t('owes', { a: name(p.from), x: money(p.amount), b: name(p.to) })}</span>
                <button className="btn ghost small" onClick={() => markPaid(p.from, p.to, p.amount)}>
                  {t('mark_paid')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {state.recurring.length > 0 && (
        <Section title={t('fixed_title')}>
          <ul className="list">
            {state.recurring.map((r) => (
              <li key={r.id} className="card item">
                <span className="grow">
                  {r.type === 'uscita' ? '↓' : '↑'} {r.description} · {money(r.amount)} · {t('on_day', { d: r.day })}
                </span>
                <button className="btn ghost small" onClick={() => stopRecurring(r.id, r.description)}>
                  {t('stop')}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t('movements')}>
        {list.length === 0 ? (
          <Empty icon="💶">{t('empty_mov')}</Empty>
        ) : (
          <ul className="list">
            {list.map((tx) => (
              <li key={tx.id} className="card item">
                <span className={`money-ico ${tx.type}`} aria-hidden="true">
                  {tx.type === 'uscita' ? '↓' : '↑'}
                </span>
                <span className="grow">
                  <strong>
                    <Translated text={tx.description} from={tx.lang} />
                  </strong>
                  <span className="muted small block">
                    {date(tx.date)} · {t(catKey(tx.category))} · {tx.paidBy ? name(tx.paidBy) : t('common_fund')}
                    {tx.split.length > 0 && ` · ${t('split_among', { n: tx.split.length })}`}
                    {tx.recurringId && ` · ${t('monthly')}`}
                  </span>
                </span>
                <strong className={tx.type === 'uscita' ? 'neg' : 'pos'}>
                  {tx.type === 'uscita' ? '−' : '+'}
                  {money(tx.amount)}
                </strong>
                <button className="icon-btn" onClick={() => remove(tx)} aria-label={t('delete_x', { x: tx.description })}>
                  🗑
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Modal open={adding} title={t('modal_new_mov')} onClose={() => setAdding(false)} closeLabel={t('close')}>
        <MoneyForm onSave={save} />
      </Modal>
    </div>
  );
}
