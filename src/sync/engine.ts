import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { AppState } from '../types';
import { canonical, diffShadow, isKnownKind, keyOf, type Op, type RemoteItem } from './diff';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

const CFG_KEY = 'tuhogar:sync';
const SHADOW_KEY = 'tuhogar:shadow';
const OUTBOX_KEY = 'tuhogar:outbox';
const TABLE = 'tuhogar_items';
const BATCH = 200;

export const syncAvailable = Boolean(URL && KEY);

let client: Promise<SupabaseClient> | null = null;
/** La libreria di Supabase si scarica solo quando la casa è condivisa: l'app parte più veloce. */
function sb(): Promise<SupabaseClient> {
  if (!URL || !KEY) return Promise.reject(new Error('sync non configurata'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tuhogar:auth' } }),
  );
  return client;
}

export interface SyncConfig {
  householdId: string;
  inviteCode: string;
  lastPulled: string | null;
}

export type SyncStatus = 'off' | 'connecting' | 'ok' | 'pending' | 'error';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* spazio pieno: la sincronizzazione riprova al prossimo cambiamento */
  }
}

export const loadConfig = () => read<SyncConfig | null>(CFG_KEY, null);

export function clearSyncStorage() {
  for (const k of [CFG_KEY, SHADOW_KEY, OUTBOX_KEY]) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* niente da fare */
    }
  }
}

/** Accesso anonimo: nessuna email né password, la sessione resta sul telefono. */
async function ensureUser(): Promise<string> {
  const auth = (await sb()).auth;
  const { data } = await auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await auth.signInAnonymously();
  if (error || !signed.user) throw error ?? new Error('accesso non riuscito');
  return signed.user.id;
}

export async function createHousehold(): Promise<SyncConfig> {
  await ensureUser();
  const { data, error } = await (await sb()).rpc('tuhogar_create_household');
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) throw error ?? new Error('casa non creata');
  const cfg: SyncConfig = { householdId: row.household_id, inviteCode: row.invite_code, lastPulled: null };
  clearSyncStorage();
  write(CFG_KEY, cfg);
  return cfg;
}

/** Restituisce null se il codice non esiste. */
export async function joinHousehold(code: string): Promise<SyncConfig | null> {
  await ensureUser();
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const { data, error } = await (await sb()).rpc('tuhogar_join_household', { code: clean });
  if (error) throw error;
  if (!data) return null;
  const cfg: SyncConfig = { householdId: data as string, inviteCode: clean, lastPulled: null };
  clearSyncStorage();
  write(CFG_KEY, cfg);
  return cfg;
}

interface Callbacks {
  /** Stato attuale (sempre aggiornato, anche subito dopo applyRemote). */
  getState: () => AppState;
  /** Applica le modifiche degli altri telefoni. */
  applyRemote: (items: RemoteItem[]) => void;
  onStatus: (status: SyncStatus, pending: number) => void;
}

/**
 * Sincronizzazione «prima in locale»: l'app lavora sempre sui dati del telefono;
 * le modifiche vanno in una coda (outbox) che si svuota quando c'è connessione,
 * e le modifiche degli altri arrivano in tempo reale. Vince l'ultima modifica.
 */
export class SyncEngine {
  private shadow = read<Record<string, string>>(SHADOW_KEY, {});
  private outbox = read<Record<string, Op>>(OUTBOX_KEY, {});
  private cfg: SyncConfig;
  private uid: string | null = null;
  private ready = false;
  private flushing = false;
  private failed = false;
  private channel: RealtimeChannel | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private stopped = false;
  private cb: Callbacks;

  constructor(cfg: SyncConfig, cb: Callbacks) {
    this.cfg = cfg;
    this.cb = cb;
  }

  get inviteCode() {
    return this.cfg.inviteCode;
  }

  private report() {
    const pending = Object.keys(this.outbox).length;
    if (this.stopped) return;
    this.cb.onStatus(!this.ready ? 'connecting' : this.failed ? 'error' : pending > 0 ? 'pending' : 'ok', pending);
  }

  private save() {
    write(SHADOW_KEY, this.shadow);
    write(OUTBOX_KEY, this.outbox);
    write(CFG_KEY, this.cfg);
  }

  private readonly onOnline = () => {
    void this.pull().then(() => this.flush());
  };

  async start() {
    this.report();
    try {
      this.uid = await ensureUser();
      await this.pull();
      this.ready = true;
      this.noteLocal(this.cb.getState());
      await this.subscribe();
    } catch {
      this.failed = true;
      this.ready = true;
      this.noteLocal(this.cb.getState());
    }
    window.addEventListener('online', this.onOnline);
    this.timer = setInterval(() => {
      if (this.failed || Object.keys(this.outbox).length > 0) void this.pull().then(() => this.flush());
    }, 30_000);
    this.report();
  }

  stop() {
    this.stopped = true;
    window.removeEventListener('online', this.onOnline);
    if (this.timer) clearInterval(this.timer);
    if (this.channel) {
      const ch = this.channel;
      void sb().then((c) => c.removeChannel(ch));
    }
  }

  /** Da chiamare a ogni cambiamento dello stato locale. */
  noteLocal(state: AppState) {
    if (!this.ready || this.stopped) return;
    const ops = diffShadow(this.shadow, state);
    if (ops.length === 0) return;
    for (const op of ops) this.outbox[keyOf(op.kind, op.id)] = op;
    this.save();
    this.report();
    void this.flush();
  }

  async flush() {
    if (this.flushing || this.stopped || !navigator.onLine) return;
    const entries = Object.entries(this.outbox).slice(0, BATCH);
    if (entries.length === 0) return;
    this.flushing = true;
    try {
      if (!this.uid) this.uid = await ensureUser();
      const rows = entries.map(([, op]) => ({ household_id: this.cfg.householdId, kind: op.kind, id: op.id, data: op.data, deleted: op.data === null }));
      const { error } = await (await sb()).from(TABLE).upsert(rows, { onConflict: 'household_id,kind,id' });
      if (error) throw error;
      // Tolgo dalla coda solo ciò che non è cambiato nel frattempo.
      for (const [key, op] of entries) if (this.outbox[key] === op) delete this.outbox[key];
      this.failed = false;
      this.save();
    } catch {
      this.failed = true;
    } finally {
      this.flushing = false;
      this.report();
    }
    if (!this.failed && Object.keys(this.outbox).length > 0) void this.flush();
  }

  /** Scarica ciò che è cambiato dall'ultima volta (con 5 secondi di margine). */
  async pull() {
    if (this.stopped) return;
    let since = this.cfg.lastPulled ? new Date(new Date(this.cfg.lastPulled).getTime() - 5000).toISOString() : '1970-01-01T00:00:00Z';
    for (;;) {
      const { data, error } = await (await sb())
        .from(TABLE)
        .select('kind,id,data,deleted,updated_at,updated_by')
        .eq('household_id', this.cfg.householdId)
        .gt('updated_at', since)
        .order('updated_at', { ascending: true })
        .limit(1000);
      if (error) throw error;
      const rows = (data ?? []) as RemoteItem[];
      this.receive(rows);
      if (rows.length < 1000) break;
      since = rows[rows.length - 1].updated_at!;
    }
    this.failed = false;
  }

  private receive(rows: RemoteItem[]) {
    const fresh: RemoteItem[] = [];
    for (const r of rows) {
      if (r.updated_at && (!this.cfg.lastPulled || r.updated_at > this.cfg.lastPulled)) this.cfg.lastPulled = r.updated_at;
      if (!isKnownKind(r.kind)) continue; // tipo di un'app più nuova: lo ignoro senza toccarlo
      const key = keyOf(r.kind, r.id);
      if (this.outbox[key]) continue; // la mia modifica in attesa ha la precedenza
      const json = r.deleted ? undefined : canonical(r.data);
      if (json === undefined) {
        if (!(key in this.shadow)) continue;
        delete this.shadow[key];
      } else {
        if (this.shadow[key] === json) continue;
        this.shadow[key] = json;
      }
      fresh.push(r);
    }
    this.save();
    if (fresh.length > 0) this.cb.applyRemote(fresh);
  }

  private async subscribe() {
    const c = await sb();
    if (this.stopped) return;
    this.channel = c
      .channel(`tuhogar:${this.cfg.householdId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLE, filter: `household_id=eq.${this.cfg.householdId}` }, (payload) => {
        const row = payload.new as RemoteItem | undefined;
        if (!row || !row.kind) return;
        if (row.updated_by && row.updated_by === this.uid) return; // la mia stessa modifica
        this.receive([row]);
      })
      .subscribe((status) => {
        // Dopo una riconnessione recupero quello che è successo nel frattempo.
        if (status === 'SUBSCRIBED') void this.pull().then(() => this.flush()).catch(() => undefined);
      });
  }
}
