import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Lang } from './types';
import { createEmpty, createSeed, ME_ID } from './seed';
import { generateRecurring } from './logic/money';
import { monthOf, today } from './logic/dates';
import { deviceLang, type Key } from './i18n';
import { newId } from './logic/id';
import { isState, migrate } from './logic/persist';
import { settleProposals } from './logic/proposals';
import { applyItems, type RemoteItem } from './sync/diff';
import { SyncEngine, clearSyncStorage, createHousehold, joinHousehold, loadConfig, syncAvailable, type SyncConfig, type SyncStatus } from './sync/engine';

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
  const { recurring, created } = generateRecurring(s.recurring, monthOf(today()));
  if (created.length === 0) return s;
  const have = new Set(s.transactions.map((t) => t.id));
  return { ...s, recurring, transactions: [...s.transactions, ...created.filter((t) => !have.has(t.id))] };
}

export interface SetupInput {
  name: string;
  lang: Lang;
  house: string;
  example: boolean;
}

export interface SyncInfo {
  available: boolean;
  status: SyncStatus;
  pending: number;
  inviteCode: string | null;
  share: () => Promise<Key | null>;
  join: (code: string, name: string, lang: Lang) => Promise<Key | null>;
  leave: () => void;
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
  sync: SyncInfo;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load);
  const [state, setState] = useState<AppState>(() => catchUp(initial.state));
  const [warning, setWarning] = useState<Key | null>(initial.warning);
  const [status, setStatus] = useState<SyncStatus>('off');
  const [pending, setPending] = useState(0);
  const [inviteCode, setInviteCode] = useState<string | null>(() => (syncAvailable ? loadConfig()?.inviteCode ?? null : null));
  const stateRef = useRef(state);
  const engine = useRef<SyncEngine | null>(null);

  useEffect(() => {
    stateRef.current = state;
    engine.current?.noteLocal(state);
    if (!state.settings.onboarded) return; // non salvare finché la casa non è creata
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- il salvataggio è un sistema esterno: l'errore va mostrato
      setWarning('warn_full');
    }
  }, [state]);

  const startEngine = useCallback((cfg: SyncConfig) => {
    engine.current?.stop();
    const e = new SyncEngine(cfg, {
      getState: () => stateRef.current,
      applyRemote: (items: RemoteItem[]) => {
        const next = settleProposals(catchUp(applyItems(stateRef.current, items)));
        stateRef.current = next;
        setState(next);
      },
      onStatus: (s, n) => {
        setStatus(s);
        setPending(n);
      },
    });
    engine.current = e;
    setInviteCode(cfg.inviteCode);
    void e.start();
  }, []);

  // All'avvio: se questo telefono fa parte di una casa condivisa, riparte la sincronizzazione.
  useEffect(() => {
    const cfg = syncAvailable ? loadConfig() : null;
    if (cfg && stateRef.current.settings.onboarded) startEngine(cfg);
    return () => engine.current?.stop();
  }, [startEngine]);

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

  // Ogni modifica passa da settleProposals: se tutti hanno accettato una proposta, entra nella lista.
  const update = useCallback((fn: Updater) => setState((s) => settleProposals(fn(s))), []);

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

  const leave = useCallback(() => {
    engine.current?.stop();
    engine.current = null;
    clearSyncStorage();
    setInviteCode(null);
    setStatus('off');
    setPending(0);
  }, []);

  const share = useCallback(async (): Promise<Key | null> => {
    try {
      startEngine(await createHousehold());
      return null;
    } catch {
      return 'e_share_failed';
    }
  }, [startEngine]);

  /** Entra in una casa esistente: parte vuota e scarica tutto dagli altri telefoni. */
  const join = useCallback(
    async (code: string, name: string, lang: Lang): Promise<Key | null> => {
      try {
        const cfg = await joinHousehold(code);
        if (!cfg) return 'e_code_wrong';
        const me = newId();
        const base = createEmpty(lang);
        const next: AppState = {
          ...base,
          members: [{ id: me, name, lang, hue: Math.floor(Math.random() * 360) }],
          settings: { ...base.settings, meId: me, onboarded: true },
        };
        stateRef.current = next;
        setState(next);
        startEngine(cfg);
        return null;
      } catch {
        return 'e_share_failed';
      }
    },
    [startEngine],
  );

  const reset = useCallback(() => {
    leave();
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* se il salvataggio è bloccato basta azzerare lo stato */
    }
    setState(createEmpty(deviceLang()));
  }, [leave]);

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

  const sync = useMemo<SyncInfo>(
    () => ({ available: syncAvailable, status, pending, inviteCode, share, join, leave }),
    [status, pending, inviteCode, share, join, leave],
  );

  const value = useMemo(
    () => ({ state, update, setup, reset, importData, warning, dismissWarning: () => setWarning(null), sync }),
    [state, update, setup, reset, importData, warning, sync],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore fuori da StoreProvider');
  return c;
}
