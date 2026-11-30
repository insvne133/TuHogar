import type { AppState, Lang, Recipe } from './types';
import { addDays, monthOf, today } from './logic/dates';

const r = (id: string, name: string, meal: Recipe['meal'], minutes: number, servings: number, ing: [string, string][], steps: string): Recipe => ({
  id,
  name,
  meal,
  minutes,
  servings,
  ingredients: ing.map(([n, q]) => ({ name: n, qty: q })),
  steps,
});

/** Ricette di esempio (in italiano: sono contenuti dell'utente, si possono modificare). */
export const SEED_RECIPES: Recipe[] = [
  r('r-porridge', 'Porridge con frutta', 'colazione', 10, 2, [['Fiocchi d’avena', '100 g'], ['Latte', '400 ml'], ['Banane', '1'], ['Miele', '2 cucchiaini']],
    'Scalda il latte in un pentolino.\nAggiungi l’avena e mescola per 5 minuti a fuoco basso.\nVersa nelle ciotole, aggiungi la banana a fette e un filo di miele.'),
  r('r-yogurt', 'Yogurt, cereali e frutti di bosco', 'colazione', 5, 2, [['Yogurt', '2 vasetti'], ['Cereali', '60 g'], ['Frutti di bosco', '100 g']],
    'Versa lo yogurt nelle ciotole.\nAggiungi cereali e frutti di bosco appena prima di mangiare, così restano croccanti.'),
  r('r-toast', 'Toast prosciutto e formaggio (merenda)', 'colazione', 8, 2, [['Pane', '4 fette'], ['Prosciutto', '4 fette'], ['Formaggio', '4 fette']],
    'Componi i toast.\nCuoci in padella antiaderente 3 minuti per lato, schiacciando leggermente.'),
  r('r-pomodoro', 'Pasta al pomodoro e basilico', 'pranzo', 20, 2, [['Pasta', '180 g'], ['Passata di pomodoro', '300 g'], ['Aglio', '1 spicchio'], ['Basilico', 'qualche foglia'], ['Olio extravergine', '2 cucchiai'], ['Parmigiano', 'q.b.']],
    'Metti a bollire l’acqua salata.\nIn padella scalda olio e aglio, aggiungi la passata e cuoci 10 minuti.\nScola la pasta al dente, saltala nel sugo con il basilico.\nServi con parmigiano.'),
  r('r-insalata', 'Insalata di ceci, tonno e pomodorini', 'pranzo', 10, 2, [['Ceci', '1 barattolo'], ['Tonno', '2 scatolette'], ['Pomodorini', '200 g'], ['Rucola', '1 busta'], ['Olio extravergine', '2 cucchiai'], ['Limone', '1/2']],
    'Sciacqua i ceci.\nTaglia i pomodorini a metà.\nUnisci tutto in una ciotola e condisci con olio, limone e sale.'),
  r('r-pollo', 'Pollo al limone con patate', 'cena', 45, 2, [['Pollo', '400 g'], ['Patate', '500 g'], ['Limone', '1'], ['Rosmarino', '1 rametto'], ['Olio extravergine', '3 cucchiai']],
    'Accendi il forno a 200 °C.\nTaglia le patate a spicchi e il pollo a pezzi.\nCondisci con olio, succo di limone, rosmarino, sale e pepe.\nInforna per 35–40 minuti, girando a metà cottura.'),
  r('r-frittata', 'Frittata di zucchine', 'cena', 20, 2, [['Uova', '4'], ['Zucchine', '2'], ['Parmigiano', '30 g'], ['Olio extravergine', '1 cucchiaio']],
    'Taglia le zucchine a rondelle e cuocile in padella con l’olio per 8 minuti.\nSbatti le uova con parmigiano e sale.\nVersa sulle zucchine, cuoci 4 minuti per lato con il coperchio.'),
];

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
    settings: { hue: 265, mode: 'dark', meId: ME_ID, notifications: false, householdName: '', onboarded: false },
  };
}

/** Casa con dati di esempio per provare tutte le sezioni. */
export function createSeed(lang: Lang = 'it'): AppState {
  const t = today();
  const m = monthOf(t);
  const base = createEmpty(lang);
  return {
    ...base,
    members: [
      { id: ME_ID, name: 'Io', hue: 265, lang },
      { id: 'm-coinq', name: 'Sam', hue: 160, lang: lang === 'es' ? 'it' : 'es' },
    ],
    tasks: [
      { id: 't-1', title: 'Portare fuori la spazzatura', notes: 'Umido e plastica', due: t, repeat: 'weekly', rotate: true, assignee: ME_ID, createdAt: `${t}T08:00:00.000Z`, completedAt: null, completedBy: null },
      { id: 't-2', title: 'Pulire il bagno', notes: '', due: addDays(t, 2), repeat: 'weekly', rotate: true, assignee: 'm-coinq', createdAt: `${t}T08:01:00.000Z`, completedAt: null, completedBy: null },
      { id: 't-3', title: 'Pagare la bolletta della luce', notes: '', due: addDays(t, 5), repeat: 'none', rotate: false, assignee: null, createdAt: `${t}T08:02:00.000Z`, completedAt: null, completedBy: null },
    ],
    shopping: [
      { id: 's-1', name: 'Latte', qty: '1 l', aisle: 'dairy', checked: false },
      { id: 's-2', name: 'Detersivo piatti', qty: '', aisle: 'cleaning', checked: false },
    ],
    pantry: [
      { id: 'p-1', name: 'Pasta', qty: '1 kg' },
      { id: 'p-2', name: 'Olio extravergine', qty: '1 bottiglia' },
      { id: 'p-3', name: 'Aglio', qty: '' },
    ],
    recipes: SEED_RECIPES,
    transactions: [
      { id: 'x-1', type: 'uscita', amount: 6240, date: `${m}-03`, description: 'Spesa supermercato', category: 'food', paidBy: ME_ID, split: [ME_ID, 'm-coinq'], recurringId: null },
      { id: 'x-2', type: 'uscita', amount: 4800, date: `${m}-08`, description: 'Bolletta gas', category: 'bills', paidBy: 'm-coinq', split: [ME_ID, 'm-coinq'], recurringId: null },
    ],
    notes: [
      { id: 'n-1', title: 'Wi-Fi e regole di casa', body: 'Rete: CasaNostra\nSilenzio dopo le 23.\nOspiti: avvisare in chat.', pinned: true, updatedAt: new Date().toISOString() },
    ],
    messages: [
      { id: 'c-1', authorId: 'm-coinq', text: lang === 'es' ? 'Ciao! Stasera cucino io 🍝' : '¡Hola! Esta noche cocino yo 🍝', lang: lang === 'es' ? 'it' : 'es', at: new Date().toISOString() },
    ],
  };
}
