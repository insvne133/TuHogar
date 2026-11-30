import { describe, expect, it as test } from 'vitest';
import { applyItems, canonical, diffShadow, type Op } from './diff';
import { createEmpty, createSeed } from '../seed';
import type { AppState } from '../types';

/** Simula il server: applica le operazioni di un telefono e le gira all'altro. */
const toRemote = (ops: Op[]) => ops.map((o) => ({ kind: o.kind, id: o.id, data: o.data, deleted: o.data === null }));

describe('sincronizzazione', () => {
  test('canonical ignora l’ordine delle chiavi', () => {
    expect(canonical({ b: 1, a: { d: 2, c: [1, { y: 1, x: 2 }] } })).toBe(canonical({ a: { c: [1, { x: 2, y: 1 }], d: 2 }, b: 1 }));
  });

  test('la prima volta invia tutto, la seconda niente', () => {
    const s = createSeed();
    const shadow: Record<string, string> = {};
    const first = diffShadow(shadow, s);
    expect(first.length).toBe(18); // 17 elementi di esempio + nome della casa
    expect(diffShadow(shadow, s)).toEqual([]);
  });

  test('invia solo ciò che cambia, e le cancellazioni', () => {
    const s = createSeed();
    const shadow: Record<string, string> = {};
    diffShadow(shadow, s);
    const next: AppState = {
      ...s,
      tasks: s.tasks.map((t) => (t.id === 't-1' ? { ...t, title: 'Spazzatura' } : t)),
      notes: [],
    };
    const ops = diffShadow(shadow, next);
    expect(ops).toHaveLength(2);
    expect(ops.find((o) => o.kind === 'tasks')).toMatchObject({ id: 't-1' });
    expect(ops.find((o) => o.kind === 'notes')).toMatchObject({ id: 'n-1', data: null });
  });

  test('tema e «Io sono» restano del telefono', () => {
    const s = createSeed();
    const shadow: Record<string, string> = {};
    diffShadow(shadow, s);
    expect(diffShadow(shadow, { ...s, settings: { ...s.settings, hue: 10, mode: 'light', meId: 'm-coinq' } })).toEqual([]);
  });

  test('due telefoni arrivano allo stesso stato', () => {
    const a = createSeed();
    const shadowA: Record<string, string> = {};
    const shadowB: Record<string, string> = {};
    // B entra vuoto e riceve tutto da A
    let b = applyItems({ ...createEmpty('es'), members: [] }, toRemote(diffShadow(shadowA, a)));
    diffShadow(shadowB, b);
    expect(b.tasks).toEqual(a.tasks);
    expect(b.settings.householdName).toBe(a.settings.householdName);
    // B aggiunge un messaggio e cancella un compito; A li riceve
    b = { ...b, messages: [...b.messages, { id: 'c-2', authorId: 'm-coinq', text: 'Vale', lang: 'es', at: '2999-01-01T00:00:00.000Z' }], tasks: b.tasks.filter((t) => t.id !== 't-3') };
    const fromB = toRemote(diffShadow(shadowB, b));
    const a2 = applyItems(a, fromB);
    expect(a2.messages.at(-1)?.text).toBe('Vale');
    expect(a2.tasks.map((t) => t.id)).toEqual(['t-1', 't-2']);
    // A aggiorna la shadow come fa il motore quando riceve, e non rimanda indietro nulla
    for (const r of fromB) {
      if (r.deleted) delete shadowA[`${r.kind}:${r.id}`];
      else shadowA[`${r.kind}:${r.id}`] = canonical(r.data);
    }
    expect(diffShadow(shadowA, a2).filter((o) => o.kind !== 'meta')).toEqual([]);
  });

  test('ignora dati remoti malformati', () => {
    const s = createSeed();
    const out = applyItems(s, [
      { kind: 'tasks', id: 'x', data: { id: 'altro' }, deleted: false },
      { kind: 'sconosciuto', id: 'y', data: { id: 'y' }, deleted: false },
    ]);
    expect(out.tasks).toEqual(s.tasks);
  });

  test('un telefono con app vecchia non cancella i tipi di dati che non conosce', () => {
    const s = createSeed();
    const shadow: Record<string, string> = { 'futuro:x1': '{"id":"x1"}' };
    const ops = diffShadow(shadow, s);
    expect(ops.some((o) => o.kind === ('futuro' as never))).toBe(false);
    expect(shadow['futuro:x1']).toBeDefined();
  });
});
