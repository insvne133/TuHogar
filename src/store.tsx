import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, Lang } from './types';
import { createEmpty, createSeed, ME_ID } from './seed';
import { generateRecurring } from './logic/money';
import { monthOf, today } from './logic/dates';
import { deviceLang, type Key } from './i18n';
import { newId } from './logic/id';
import { isState, migrate } from './logic/persist';

const KEY = 'tuhogar:v1';

interface Loaded {
  state: AppState;
  warning: Key | null;
}

function load(): Loaded {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { state: createEmpty(deviceLang()), warning: null };
    const parsed: unknown = JSON.parse(raw);
    if (isState(parsed)) return { state: migrate(parsed), warning: null };
    return { state: createEmpty(deviceLang()), warning: 'warn_corrupt' };
  } catch {
    return { state: createEmpty(deviceLang()), warning: 'warn_read' };
  }
}

/** Genera i movimenti delle spese fisse arrivate a scadenza. */
function catchUp(s: AppState): AppState {
  const { recurring, created } = generateRecurring(s.recurring, monthOf(today()), newId);
  if (created.length === 0) return s;
  return { ...s, recurring, transactions: [...s.transactions, ...created] };
}

export interface SetupInput {
  name: string;
  lang: Lang;
  house: string;
  example: boolean;
}

type Updater = (s: AppState) => AppState;
interface Ctx {
  state: AppState;
  update: (fn: Updater) => void;
  setup: (input: SetupInput) => void;
  reset: () => void;
  importData: (json: string) => Key | null;
  warning: Key | null;
  dismissWarning: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load);
  const [state, setState] = useState<AppState>(() => catchUp(initial.state));
  const [warning, setWarning] = useState<Key | null>(initial.warning);

  useEffect(() => {
    if (!state.settings.onboarded) return; // non salvare finché la casa non è creata
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- il salvataggio è un sistema esterno: l'errore va mostrato
      setWarning('warn_full');
    }
  }, [state]);

  // Altre schede aperte: tieni i dati allineati.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const parsed: unknown = JSON.parse(e.newValue);
        if (isState(parsed)) setState(migrate(parsed));
      } catch {
        /* dato non valido da un'altra scheda: si ignora */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: Updater) => setState((s) => fn(s)), []);

  const setup = useCallback(({ name, lang, house, example }: SetupInput) => {
    const base = example ? createSeed(lang) : createEmpty(lang);
    setState(
      catchUp({
        ...base,
        members: base.members.map((m) => (m.id === ME_ID ? { ...m, name, lang } : m)),
        settings: { ...base.settings, householdName: house, onboarded: true },
      }),
    );
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* se il salvataggio è bloccato basta azzerare lo stato */
    }
    setState(createEmpty(deviceLang()));
  }, []);

  const importData = useCallback((json: string): Key | null => {
    try {
      const parsed: unknown = JSON.parse(json);
      if (!isState(parsed)) return 'e_backup_invalid';
      setState(catchUp(migrate({ ...parsed, settings: { ...parsed.settings, onboarded: true } })));
      return null;
    } catch {
      return 'e_backup_unreadable';
    }
  }, []);

  const value = useMemo(
    () => ({ state, update, setup, reset, importData, warning, dismissWarning: () => setWarning(null) }),
    [state, update, setup, reset, importData, warning],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore fuori da StoreProvider');
  return c;
}
