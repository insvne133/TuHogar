import { describe, expect, it as test } from 'vitest';
import { approve, approvedBy, openProposals, propose, revise, settleProposals, waitingFor, withdraw } from './proposals';
import { createSeed } from '../seed';
import type { AppState } from '../types';
import { applyItems, diffShadow } from '../sync/diff';

let n = 0;
const id = () => `p-${++n}`;
const base = (): AppState => ({ ...createSeed(), shopping: [] });
const items = [
  { name: 'Latte', qty: '2 l' },
  { name: 'Pane', qty: '' },
  { name: '  ', qty: '1' },
  { name: 'latte', qty: '1 l' }, // doppione: entra una volta sola nella lista
];

describe('proposte di spesa', () => {
  test('chi propone la accetta già; serve anche l’altro', () => {
    const s = propose(base(), { items, estimate: 1200, note: '' }, 'm-io', 'it', id);
    const p = openProposals(s)[0];
    expect(p.items).toHaveLength(3); // la riga vuota sparisce
    expect(approvedBy(s, p)).toEqual(['m-io']);
    expect(waitingFor(s, p)).toEqual(['m-coinq']);
    expect(s.shopping).toHaveLength(0);
  });

  test('quando tutti accettano diventa la lista della spesa', () => {
    let s = propose(base(), { items, estimate: null, note: '' }, 'm-io', 'it', id);
    const pid = s.proposals[0].id;
    s = approve(s, pid, 'm-coinq');
    expect(s.proposals[0].status).toBe('done');
    expect(s.shopping.map((i) => i.name)).toEqual(['Latte', 'Pane']);
    expect(s.shopping[0].aisle).toBe('dairy');
    expect(approve(s, pid, 'm-coinq')).toBe(s); // doppio clic
  });

  test('chi modifica la ripropone e le approvazioni ripartono', () => {
    let s = propose(base(), { items, estimate: null, note: '' }, 'm-io', 'it', id);
    const pid = s.proposals[0].id;
    s = revise(s, pid, { items: [{ name: 'Latte senza lattosio', qty: '2 l' }], estimate: 500, note: 'meglio così' }, 'm-coinq', 'es');
    const p = s.proposals[0];
    expect(p).toMatchObject({ version: 2, editedBy: 'm-coinq', status: 'open', lang: 'es' });
    expect(approvedBy(s, p)).toEqual(['m-coinq']);
    s = approve(s, pid, 'm-io');
    expect(s.shopping.map((i) => i.name)).toEqual(['Latte senza lattosio']);
  });

  test('ritirata non chiede più approvazioni', () => {
    let s = propose(base(), { items, estimate: null, note: '' }, 'm-io', 'it', id);
    s = withdraw(s, s.proposals[0].id);
    expect(openProposals(s)).toHaveLength(0);
  });

  test('due telefoni che accettano insieme: niente doppioni nella lista', () => {
    // A propone; B e C (stessa casa a 3) accettano contemporaneamente
    let a = { ...base(), members: [...base().members, { id: 'm-3', name: 'Jo', hue: 1, lang: 'de' as const }] };
    a = propose(a, { items, estimate: null, note: '' }, 'm-io', 'it', id);
    const pid = a.proposals[0].id;
    const b = approve(a, pid, 'm-coinq');
    const c = approve(a, pid, 'm-3');
    // ognuno riceve l'approvazione dell'altro
    const sb: Record<string, string> = {};
    diffShadow(sb, a);
    const fromB = diffShadow(sb, b).map((o) => ({ kind: o.kind, id: o.id, data: o.data, deleted: o.data === null }));
    const sc: Record<string, string> = {};
    diffShadow(sc, a);
    const fromC = diffShadow(sc, c).map((o) => ({ kind: o.kind, id: o.id, data: o.data, deleted: o.data === null }));
    const b2 = settleProposals(applyItems(b, fromC));
    const c2 = settleProposals(applyItems(c, fromB));
    expect(b2.shopping.map((i) => i.id).sort()).toEqual(c2.shopping.map((i) => i.id).sort());
    expect(b2.shopping).toHaveLength(2);
    expect(b2.proposals[0].status).toBe('done');
  });

  test('menu: quando tutti accettano le scelte entrano nella settimana', () => {
    let s: AppState = { ...base(), plan: [{ id: 'old', date: '2026-12-01', meal: 'pranzo', recipeId: 'r-porridge' }] };
    s = propose(s, { kind: 'menu', items: [], menu: [
      { date: '2026-12-01', meal: 'pranzo', recipeId: 'r-pomodoro' },
      { date: '2026-12-01', meal: 'pranzo', recipeId: 'r-frittata' }, // stesso pasto: vale l'ultima
      { date: '2026-12-02', meal: 'cena', recipeId: 'r-frittata' },
    ], estimate: null, note: '' }, 'm-io', 'it', id);
    const p = openProposals(s, 'menu')[0];
    expect(p.menu).toHaveLength(2);
    expect(openProposals(s, 'shopping')).toHaveLength(0);
    expect(s.plan).toHaveLength(1); // non ancora accettato
    s = approve(s, p.id, 'm-coinq');
    expect(s.plan.map((e) => `${e.date} ${e.meal} ${e.recipeId}`).sort()).toEqual(['2026-12-01 pranzo r-frittata', '2026-12-02 cena r-frittata']);
    expect(s.shopping).toHaveLength(0);
  });
});
