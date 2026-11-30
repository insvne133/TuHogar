import type { Id, Recurring, Transaction } from '../types';
import { addMonthKey, monthOf } from './dates';

export const MAX_CENTS = 100_000_000; // 1 milione di euro

export type AmountError = 'e_amount_empty' | 'e_amount_neg' | 'e_amount_fmt' | 'e_amount_zero' | 'e_amount_big';

/** "12,50" | "12.5" | "1.234,56" → centesimi. Se non va, restituisce la chiave del messaggio d'errore. */
export function parseAmount(raw: string): { cents: number } | { error: AmountError } {
  const s = raw.trim().replace(/\s|€/g, '');
  if (!s) return { error: 'e_amount_empty' };
  let norm = s;
  if (s.includes(',') && s.includes('.')) norm = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) norm = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(norm)) {
    if (/^-/.test(s)) return { error: 'e_amount_neg' };
    return { error: 'e_amount_fmt' };
  }
  const cents = Math.round(Number(norm) * 100);
  if (cents <= 0) return { error: 'e_amount_zero' };
  if (cents > MAX_CENTS) return { error: 'e_amount_big' };
  return { cents };
}

export const formatCents = (c: number, locale = 'it-IT') => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(c / 100);

/** Saldo per persona: positivo = deve ricevere, negativo = deve dare. */
export function balances(txs: Transaction[], memberIds: Id[]): Map<Id, number> {
  const b = new Map<Id, number>(memberIds.map((id) => [id, 0]));
  for (const t of txs) {
    if (t.type !== 'uscita' || !t.paidBy || t.split.length === 0) continue;
    const people = t.split.filter((id) => b.has(id));
    if (people.length === 0 || !b.has(t.paidBy)) continue;
    const base = Math.floor(t.amount / people.length);
    let rest = t.amount - base * people.length;
    b.set(t.paidBy, b.get(t.paidBy)! + t.amount);
    for (const id of people) {
      const share = base + (rest > 0 ? 1 : 0);
      if (rest > 0) rest--;
      b.set(id, b.get(id)! - share);
    }
  }
  return b;
}

export interface Settlement {
  from: Id;
  to: Id;
  amount: number;
}

/** Il minor numero di pagamenti per pareggiare i conti (metodo greedy). */
export function settle(bal: Map<Id, number>): Settlement[] {
  const debt = [...bal].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const cred = [...bal].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  debt.sort((a, b) => b.v - a.v);
  cred.sort((a, b) => b.v - a.v);
  const out: Settlement[] = [];
  let i = 0;
  let j = 0;
  while (i < debt.length && j < cred.length) {
    const amount = Math.min(debt[i].v, cred[j].v);
    if (amount > 0) out.push({ from: debt[i].id, to: cred[j].id, amount });
    debt[i].v -= amount;
    cred[j].v -= amount;
    if (debt[i].v === 0) i++;
    if (cred[j].v === 0) j++;
  }
  return out;
}

/**
 * Crea i movimenti delle spese fisse fino al mese corrente compreso.
 * L'id è fisso (spesa fissa + mese): se due telefoni lo creano insieme, resta un solo movimento.
 */
export function generateRecurring(rec: Recurring[], nowMonth: string): { recurring: Recurring[]; created: Transaction[] } {
  const created: Transaction[] = [];
  const recurring = rec.map((r) => {
    let month = r.lastMonth ? addMonthKey(r.lastMonth, 1) : r.startMonth;
    let last = r.lastMonth;
    let guard = 0;
    while (month <= nowMonth && guard < 120) {
      created.push({
        id: `${r.id}@${month}`,
        type: r.type,
        amount: r.amount,
        date: `${month}-${String(r.day).padStart(2, '0')}`,
        description: r.description,
        category: r.category,
        paidBy: r.paidBy,
        split: [...r.split],
        recurringId: r.id,
      });
      last = month;
      month = addMonthKey(month, 1);
      guard++;
    }
    return last === r.lastMonth ? r : { ...r, lastMonth: last };
  });
  return { recurring, created };
}

export function monthTotals(txs: Transaction[], month: string) {
  let entrate = 0;
  let uscite = 0;
  const byCat = new Map<string, number>();
  for (const t of txs) {
    if (monthOf(t.date) !== month) continue;
    if (t.type === 'entrata') entrate += t.amount;
    else {
      uscite += t.amount;
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
    }
  }
  const categories = [...byCat].sort((a, b) => b[1] - a[1]);
  return { entrate, uscite, saldo: entrate - uscite, categories };
}
