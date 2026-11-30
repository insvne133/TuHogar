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
}

export interface ShopItem {
  id: Id;
  name: string;
  qty: string;
  aisle: AisleKey;
  checked: boolean;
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
  settings: Settings;
}
