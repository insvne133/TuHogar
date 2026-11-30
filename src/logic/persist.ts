import type { AppState, Lang } from '../types';
import { isLang } from '../i18n';

export function isState(x: unknown): x is AppState {
  if (!x || typeof x !== 'object') return false;
  const s = x as Record<string, unknown>;
  return (
    s.version === 1 &&
    ['members', 'tasks', 'shopping', 'pantry', 'recipes', 'plan', 'transactions', 'recurring', 'notes', 'messages'].every((k) => Array.isArray(s[k])) &&
    !!s.settings &&
    typeof s.settings === 'object'
  );
}

/** Completa i campi mancanti nei dati salvati da versioni precedenti o da un backup. */
export function migrate(s: AppState): AppState {
  const members = s.members.map((m) => ({ ...m, lang: isLang(m.lang) ? m.lang : ('it' as Lang) }));
  const langOf = new Map(members.map((m) => [m.id, m.lang]));
  return {
    ...s,
    members,
    messages: s.messages.map((m) => ({ ...m, lang: isLang(m.lang) ? m.lang : langOf.get(m.authorId) ?? 'it' })),
    proposals: Array.isArray(s.proposals) ? s.proposals : [],
    approvals: Array.isArray(s.approvals) ? s.approvals : [],
    comments: Array.isArray(s.comments) ? s.comments : [],
    events: Array.isArray(s.events) ? s.events : [],
    settings: { ...s.settings, onboarded: s.settings.onboarded ?? true },
  };
}
