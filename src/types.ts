import type { Lang } from './i18n';

export type { Lang };
export type Id = string;
export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';
export type Meal = 'colazione' | 'pranzo' | 'cena';
export type MoneyType = 'entrata' | 'uscita';
export type ThemeMode = 'dark' | 'light';
export type AisleKey = 'produce' | 'bakery' | 'dairy' | 'meat' | 'pantry' | 'frozen' | 'drinks' | 'cleaning' | 'hygiene' | 'other';
export type CategoryKey = 'rent' | 'bills' | 'food' | 'home' | 'fun' | 'transport' | 'salary' | 'refund' | 'other';

export interface Member {
  id: Id;
  name: string;
  hue: number;
  lang: Lang;
}

export interface Task {
  id: Id;
  title: string;
  notes: string;
  due: string | null; // AAAA-MM-GG
  repeat: Repeat;
  rotate: boolean; // a turno fra i membri
  assignee: Id | null;
  createdAt: string;
  completedAt: string | null;
  completedBy: Id | null;
  createdBy?: Id | null; // chi l'ha creato (per «Nuovo da …»)
  lang?: Lang; // lingua in cui è scritto
}

export interface ShopItem {
  id: Id;
  name: string;
  qty: string;
  aisle: AisleKey;
  checked: boolean;
  lang?: Lang;
}

export interface PantryItem {
  id: Id;
  name: string;
  qty: string;
}

export interface Ingredient {
  name: string;
  qty: string;
}

export interface Recipe {
  id: Id;
  name: string;
  meal: Meal;
  servings: number;
  minutes: number;
  ingredients: Ingredient[];
  steps: string;
  lang?: Lang;
  createdBy?: Id;
}

export interface PlanEntry {
  id: Id;
  date: string;
  meal: Meal;
  recipeId: Id;
}

export interface Transaction {
  id: Id;
  type: MoneyType;
  amount: number; // centesimi
  date: string;
  description: string;
  category: CategoryKey;
  paidBy: Id | null;
  split: Id[]; // chi divide la spesa (vuoto = non divisa)
  recurringId: Id | null;
  lang?: Lang;
}

export interface Recurring {
  id: Id;
  type: MoneyType;
  amount: number;
  description: string;
  category: CategoryKey;
  day: number; // 1–28
  paidBy: Id | null;
  split: Id[];
  startMonth: string; // AAAA-MM
  lastMonth: string | null; // ultimo mese già generato
}

export interface Note {
  id: Id;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: string;
  lang?: Lang;
}

export interface Message {
  id: Id;
  authorId: Id;
  text: string;
  lang: Lang; // lingua in cui è stato scritto
  at: string;
}

export interface Settings {
  hue: number;
  mode: ThemeMode;
  meId: Id;
  notifications: boolean;
  householdName: string;
  onboarded: boolean;
}

export interface ProposalItem {
  name: string;
  qty: string;
}

export interface MenuChoice {
  date: string;
  meal: Meal;
  recipeId: Id;
}

/** Proposta (spesa o menu): tutti la devono accettare; chi non è d'accordo la modifica e la ripropone. */
export interface Proposal {
  id: Id;
  kind?: 'shopping' | 'menu'; // assente = spesa (versioni precedenti)
  items: ProposalItem[];
  menu?: MenuChoice[];
  estimate: number | null; // totale stimato in centesimi
  note: string;
  createdBy: Id;
  createdAt: string;
  version: number; // sale a ogni modifica: le approvazioni vecchie non valgono più
  editedBy: Id | null;
  editedAt: string | null;
  status: 'open' | 'done' | 'withdrawn';
  lang: Lang;
}

/** Un'approvazione per persona e versione (righe separate: due «Accetto» insieme non si sovrascrivono). */
export interface Approval {
  id: Id; // proposta:versione:persona
  proposalId: Id;
  version: number;
  memberId: Id;
  at: string;
}

/** Impegno nel calendario di una persona: tutti lo vedono. */
export interface CalEvent {
  id: Id;
  memberId: Id;
  title: string;
  date: string; // AAAA-MM-GG
  time: string; // HH:MM o '' per tutto il giorno
  lang: Lang;
  createdAt: string;
}

export interface Comment {
  id: Id;
  proposalId: Id; // a cosa si riferisce: una proposta o una ricetta
  authorId: Id;
  text: string;
  lang: Lang;
  at: string;
}

export interface AppState {
  version: 1;
  members: Member[];
  tasks: Task[];
  shopping: ShopItem[];
  pantry: PantryItem[];
  recipes: Recipe[];
  plan: PlanEntry[];
  transactions: Transaction[];
  recurring: Recurring[];
  notes: Note[];
  messages: Message[];
  proposals: Proposal[];
  approvals: Approval[];
  comments: Comment[];
  events: CalEvent[];
  settings: Settings;
}
