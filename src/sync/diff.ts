import type { AppState } from '../types';
import { migrate } from '../logic/persist';

/** Raccolte condivise fra i telefoni. Tema, «Io sono» e promemoria restano di ogni dispositivo. */
export const COLLECTIONS = ['members', 'tasks', 'shopping', 'pantry', 'recipes', 'plan', 'transactions', 'recurring', 'notes', 'messages', 'proposals', 'approvals', 'comments', 'events'] as const;
export type Collection = (typeof COLLECTIONS)[number];
export type Kind = Collection | 'meta';

export interface Op {
  kind: Kind;
  id: string;
  data: unknown; // null = eliminato
}

export interface RemoteItem {
  kind: string;
  id: string;
  data: unknown;
  deleted: boolean;
  updated_at?: string;
  updated_by?: string | null;
}

export const keyOf = (kind: string, id: string) => `${kind}:${id}`;

/** Tipi di dati che questa versione conosce. Gli altri (di versioni più nuove) non si toccano mai. */
export const isKnownKind = (kind: string): kind is Kind => kind === 'meta' || (COLLECTIONS as readonly string[]).includes(kind);

/** JSON con le chiavi in ordine: lo stesso oggetto dà sempre la stessa stringa (anche dopo il giro nel database). */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

/** Tutte le entità condivise dello stato, come chiave → oggetto. */
export function entities(state: AppState): Map<string, { kind: Kind; id: string; data: unknown }> {
  const out = new Map<string, { kind: Kind; id: string; data: unknown }>();
  for (const kind of COLLECTIONS) {
    for (const e of state[kind] as { id: string }[]) out.set(keyOf(kind, e.id), { kind, id: e.id, data: e });
  }
  out.set(keyOf('meta', 'household'), { kind: 'meta', id: 'household', data: { name: state.settings.householdName } });
  return out;
}

/** Cosa è cambiato rispetto all'ultima versione nota (shadow). Aggiorna la shadow. */
export function diffShadow(shadow: Record<string, string>, state: AppState): Op[] {
  const ops: Op[] = [];
  const now = entities(state);
  for (const [key, e] of now) {
    const json = canonical(e.data);
    if (shadow[key] !== json) {
      ops.push({ kind: e.kind, id: e.id, data: e.data });
      shadow[key] = json;
    }
  }
  for (const key of Object.keys(shadow)) {
    const i = key.indexOf(':');
    // Mai cancellare ciò che questa versione non sa leggere (arriva da un'app più nuova).
    if (!isKnownKind(key.slice(0, i))) continue;
    if (!now.has(key)) {
      ops.push({ kind: key.slice(0, i) as Kind, id: key.slice(i + 1), data: null });
      delete shadow[key];
    }
  }
  return ops;
}

const isCollection = (k: string): k is Collection => (COLLECTIONS as readonly string[]).includes(k);

/** Applica allo stato le modifiche arrivate dagli altri telefoni. */
export function applyItems(state: AppState, items: RemoteItem[]): AppState {
  if (items.length === 0) return state;
  const next: AppState = { ...state, settings: { ...state.settings } };
  const touched = new Set<Collection>();
  const maps = new Map<Collection, Map<string, unknown>>();
  const mapOf = (k: Collection) => {
    let m = maps.get(k);
    if (!m) {
      m = new Map((state[k] as { id: string }[]).map((e) => [e.id, e]));
      maps.set(k, m);
    }
    return m;
  };
  for (const it of items) {
    if (it.kind === 'meta') {
      if (it.id === 'household' && !it.deleted && it.data && typeof it.data === 'object') {
        const name = (it.data as { name?: unknown }).name;
        if (typeof name === 'string') next.settings.householdName = name;
      }
      continue;
    }
    if (!isCollection(it.kind)) continue;
    const m = mapOf(it.kind);
    touched.add(it.kind);
    const valid = it.data && typeof it.data === 'object' && (it.data as { id?: unknown }).id === it.id;
    if (it.deleted || !valid) m.delete(it.id);
    else m.set(it.id, it.data);
  }
  for (const k of touched) (next as unknown as Record<string, unknown[]>)[k] = [...mapOf(k).values()];
  if (touched.has('messages')) next.messages = [...next.messages].sort((a, b) => a.at.localeCompare(b.at));
  if (touched.has('comments')) next.comments = [...next.comments].sort((a, b) => a.at.localeCompare(b.at));
  return migrate(next);
}
