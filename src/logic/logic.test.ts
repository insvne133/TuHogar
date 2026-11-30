import { describe, expect, it as test } from 'vitest';
import { addMonths, isValidDate, nextDue, weekStart } from './dates';
import { balances, generateRecurring, monthTotals, parseAmount, settle } from './money';
import { groupByAisle, guessAisle, missingIngredients } from './shopping';
import { completeTask } from './tasks';
import { buildICS, googleCalendarLink } from './ics';
import { isState, migrate } from './persist';
import { createSeed } from '../seed';
import type { Task, Transaction } from '../types';

let n = 0;
const id = () => `id-${++n}`;

describe('date', () => {
  test('rifiuta date impossibili', () => {
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('ciao')).toBe(false);
    expect(isValidDate('2028-02-29')).toBe(true);
  });
  test('fine mese non sfora', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(nextDue('2026-12-28', 'weekly')).toBe('2027-01-04');
  });
  test('la settimana parte di lunedì', () => {
    expect(weekStart('2026-11-30')).toBe('2026-11-30'); // lunedì
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // domenica
  });
});

describe('importi', () => {
  test('formati validi', () => {
    expect(parseAmount('12,50')).toEqual({ cents: 1250 });
    expect(parseAmount('12.5')).toEqual({ cents: 1250 });
    expect(parseAmount('1.234,56 €')).toEqual({ cents: 123456 });
  });
  test('errori chiari', () => {
    expect(parseAmount('')).toEqual({ error: 'e_amount_empty' });
    expect(parseAmount('-5')).toEqual({ error: 'e_amount_neg' });
    expect(parseAmount('abc')).toEqual({ error: 'e_amount_fmt' });
    expect(parseAmount('0')).toEqual({ error: 'e_amount_zero' });
    expect(parseAmount('99999999')).toEqual({ error: 'e_amount_big' });
    expect(parseAmount('1,234')).toEqual({ error: 'e_amount_fmt' });
  });
});

describe('chi deve a chi', () => {
  const tx = (amount: number, paidBy: string, split: string[]): Transaction => ({
    id: id(), type: 'uscita', amount, date: '2026-11-01', description: 'x', category: 'food', paidBy, split, recurringId: null,
  });
  test('spesa divisa in due', () => {
    const b = balances([tx(6000, 'a', ['a', 'b'])], ['a', 'b']);
    expect(b.get('a')).toBe(3000);
    expect(b.get('b')).toBe(-3000);
    expect(settle(b)).toEqual([{ from: 'b', to: 'a', amount: 3000 }]);
  });
  test('i centesimi non si perdono (10 € in 3)', () => {
    const b = balances([tx(1000, 'a', ['a', 'b', 'c'])], ['a', 'b', 'c']);
    expect([...b.values()].reduce((x, y) => x + y, 0)).toBe(0);
  });
  test('il rimborso pareggia i conti', () => {
    const b = balances([tx(6000, 'a', ['a', 'b']), tx(3000, 'b', ['a'])], ['a', 'b']);
    expect(settle(b)).toEqual([]);
  });
  test('totali del mese per categoria', () => {
    const r = monthTotals([tx(1000, 'a', []), { ...tx(5000, 'a', []), type: 'entrata', category: 'salary' }], '2026-11');
    expect(r).toMatchObject({ entrate: 5000, uscite: 1000, saldo: 4000 });
    expect(r.categories).toEqual([['food', 1000]]);
  });
  test('spese fisse: crea i mesi mancanti una sola volta', () => {
    const rec = [{ id: 'r', type: 'uscita' as const, amount: 50000, description: 'Affitto', category: 'rent' as const, day: 5, paidBy: 'a', split: ['a', 'b'], startMonth: '2026-09', lastMonth: '2026-09' }];
    const first = generateRecurring(rec, '2026-11');
    expect(first.created.map((t) => t.date)).toEqual(['2026-10-05', '2026-11-05']);
    expect(generateRecurring(first.recurring, '2026-11').created).toHaveLength(0);
    expect(first.created.map((t) => t.id)).toEqual(['r@2026-10', 'r@2026-11']);
  });
});

describe('compiti', () => {
  const base: Task = { id: 't', title: 'Bagno', notes: '', due: '2026-11-30', repeat: 'weekly', rotate: true, assignee: 'a', createdAt: '', completedAt: null, completedBy: null };
  test('completare sposta fra i completati e passa il turno', () => {
    const out = completeTask([base], 't', 'a', ['a', 'b'], id);
    expect(out).toHaveLength(2);
    expect(out[0].completedBy).toBe('a');
    expect(out[1]).toMatchObject({ due: '2026-12-07', assignee: 'b', completedAt: null });
  });
  test('doppio clic non duplica', () => {
    const once = completeTask([base], 't', 'a', ['a', 'b'], id);
    expect(completeTask(once, 't', 'a', ['a', 'b'], id)).toBe(once);
  });
  test('compito singolo non si ricrea', () => {
    expect(completeTask([{ ...base, repeat: 'none' }], 't', 'a', ['a'], id)).toHaveLength(1);
  });
});

describe('spesa', () => {
  test('reparto indovinato in più lingue, senza falsi positivi', () => {
    expect(guessAisle('Latte')).toBe('dairy');
    expect(guessAisle('Leche')).toBe('dairy');
    expect(guessAisle('Champú')).toBe('hygiene');
    expect(guessAisle('Panna')).toBe('dairy');
    expect(guessAisle('Pan integral')).toBe('bakery');
    expect(guessAisle('Toilet paper')).toBe('cleaning');
    expect(guessAisle('Passata di pomodoro')).toBe('pantry');
    expect(guessAisle('xyz')).toBe('other');
  });
  test('dal menu: solo gli ingredienti che mancano, senza doppioni', () => {
    const s = createSeed();
    const plan = [
      { id: '1', date: '2026-12-01', meal: 'pranzo' as const, recipeId: 'r-pomodoro' },
      { id: '2', date: '2026-12-02', meal: 'cena' as const, recipeId: 'r-frittata' },
    ];
    const names = missingIngredients(plan, s.recipes, s.pantry, s.shopping).map((i) => i.name);
    expect(names).not.toContain('Pasta'); // in dispensa
    expect(names).not.toContain('Aglio'); // in dispensa
    expect(names.filter((x) => x === 'Olio extravergine')).toHaveLength(0); // in dispensa
    expect(names).toContain('Uova');
    expect(names).toContain('Basilico');
  });
  test('raggruppa per reparto', () => {
    const groups = groupByAisle(createSeed().shopping);
    expect(groups.map(([a]) => a)).toEqual(['dairy', 'cleaning']);
  });
});

describe('calendario', () => {
  test('file .ics valido con compiti e spese fisse', () => {
    const s = createSeed();
    const ics = buildICS(s.tasks, [{ id: 'r', type: 'uscita', amount: 1, description: 'Affitto, casa', category: 'rent', day: 5, paidBy: null, split: [], startMonth: '2026-12', lastMonth: null }], s.members, 'Casa');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trim().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(ics).toContain('Affitto\\, casa');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
  test('link Google Calendar solo per compiti con data', () => {
    const s = createSeed();
    expect(googleCalendarLink(s.tasks[0])).toContain('calendar.google.com');
    expect(googleCalendarLink({ ...s.tasks[0], due: null })).toBeNull();
  });
});

describe('dati salvati', () => {
  test('riconosce un backup valido e rifiuta il resto', () => {
    expect(isState(createSeed())).toBe(true);
    expect(isState({ version: 2 })).toBe(false);
    expect(isState(null)).toBe(false);
  });
  test('i dati vecchi senza lingua ricevono una lingua', () => {
    const s = createSeed('es');
    const old = { ...s, members: s.members.map((m) => ({ ...m, lang: undefined })), messages: s.messages.map((m) => ({ ...m, lang: undefined })) } as unknown as typeof s;
    const m = migrate(old);
    expect(m.members.every((x) => x.lang === 'it')).toBe(true);
    expect(m.messages.every((x) => x.lang === 'it')).toBe(true);
  });
});
