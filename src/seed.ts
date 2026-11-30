import type { AppState, Lang, Recipe } from './types';
import { addDays, monthOf, today } from './logic/dates';
import { SEED_TEXT } from './seedText';

export const ME_ID = 'm-io';

/** Casa vuota: solo la persona che apre l'app. */
export function createEmpty(lang: Lang = 'it'): AppState {
  return {
    version: 1,
    members: [{ id: ME_ID, name: '', hue: 265, lang }],
    tasks: [],
    shopping: [],
    pantry: [],
    recipes: [],
    plan: [],
    transactions: [],
    recurring: [],
    notes: [],
    messages: [],
    proposals: [],
    approvals: [],
    comments: [],
    events: [],
    settings: { hue: 265, mode: 'dark', meId: ME_ID, notifications: false, householdName: '', onboarded: false },
  };
}

/** Casa con dati di esempio, scritti nella lingua di chi si iscrive. */
export function createSeed(lang: Lang = 'it'): AppState {
  const tx = SEED_TEXT[lang];
  const samLang: Lang = lang === 'es' ? 'it' : 'es';
  const t = today();
  const m = monthOf(t);
  const base = createEmpty(lang);
  const task = (i: number, due: string, repeat: 'weekly' | 'none', assignee: string | null) => ({
    id: `t-${i + 1}`,
    title: tx.tasks[i][0],
    notes: tx.tasks[i][1],
    due,
    repeat,
    rotate: repeat !== 'none',
    assignee,
    createdAt: `${t}T08:0${i}:00.000Z`,
    completedAt: null,
    completedBy: null,
    createdBy: ME_ID,
    lang,
  });
  const recipes: Recipe[] = tx.recipes.map((r) => ({ id: r.id, name: r.name, meal: r.meal, minutes: r.minutes, servings: 2, ingredients: r.ingredients.map(([name, qty]) => ({ name, qty })), steps: r.steps }));
  return {
    ...base,
    members: [
      { id: ME_ID, name: 'Io', hue: 265, lang },
      { id: 'm-coinq', name: 'Sam', hue: 160, lang: samLang },
    ],
    tasks: [task(0, t, 'weekly', ME_ID), task(1, addDays(t, 2), 'weekly', 'm-coinq'), task(2, addDays(t, 5), 'none', null)],
    shopping: [
      { id: 's-1', name: tx.shopping[0][0], qty: tx.shopping[0][1], aisle: 'dairy', checked: false },
      { id: 's-2', name: tx.shopping[1][0], qty: tx.shopping[1][1], aisle: 'cleaning', checked: false },
    ],
    pantry: tx.pantry.map(([name, qty], i) => ({ id: `p-${i + 1}`, name, qty })),
    recipes,
    transactions: [
      { id: 'x-1', type: 'uscita', amount: 6240, date: `${m}-03`, description: tx.expenses[0], category: 'food', paidBy: ME_ID, split: [ME_ID, 'm-coinq'], recurringId: null },
      { id: 'x-2', type: 'uscita', amount: 4800, date: `${m}-08`, description: tx.expenses[1], category: 'bills', paidBy: 'm-coinq', split: [ME_ID, 'm-coinq'], recurringId: null },
    ],
    notes: [{ id: 'n-1', title: tx.note[0], body: tx.note[1], pinned: true, updatedAt: new Date().toISOString() }],
    // Sam scrive nella sua lingua: la chat la traduce per chi legge.
    messages: [{ id: 'c-1', authorId: 'm-coinq', text: SEED_TEXT[samLang].message, lang: samLang, at: new Date().toISOString() }],
    settings: { ...base.settings, householdName: tx.house },
  };
}
