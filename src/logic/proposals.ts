import type { AppState, Id, Lang, Proposal, ProposalItem } from '../types';
import { guessAisle, normalizeName } from './shopping';

export const approvalId = (proposalId: Id, version: number, memberId: Id) => `${proposalId}:${version}:${memberId}`;

/** Chi ha accettato la versione attuale (solo persone ancora in casa). */
export function approvedBy(state: AppState, p: Proposal): Id[] {
  const members = new Set(state.members.map((m) => m.id));
  return state.approvals.filter((a) => a.proposalId === p.id && a.version === p.version && members.has(a.memberId)).map((a) => a.memberId);
}

export function waitingFor(state: AppState, p: Proposal): Id[] {
  const ok = new Set(approvedBy(state, p));
  return state.members.map((m) => m.id).filter((id) => !ok.has(id));
}

export const openProposals = (state: AppState) => state.proposals.filter((p) => p.status === 'open').sort((a, b) => a.createdAt.localeCompare(b.createdAt));

function withApproval(state: AppState, p: Proposal, memberId: Id, now: string): AppState {
  const id = approvalId(p.id, p.version, memberId);
  if (state.approvals.some((a) => a.id === id)) return state;
  return { ...state, approvals: [...state.approvals, { id, proposalId: p.id, version: p.version, memberId, at: now }] };
}

export function cleanItems(items: ProposalItem[]): ProposalItem[] {
  return items.map((i) => ({ name: i.name.trim(), qty: i.qty.trim() })).filter((i) => i.name);
}

/** Nuova proposta: chi la fa la accetta già. */
export function propose(
  state: AppState,
  input: { items: ProposalItem[]; estimate: number | null; note: string },
  me: Id,
  lang: Lang,
  newId: () => string,
  now = new Date().toISOString(),
): AppState {
  const p: Proposal = {
    id: newId(),
    items: cleanItems(input.items),
    estimate: input.estimate,
    note: input.note.trim(),
    createdBy: me,
    createdAt: now,
    version: 1,
    editedBy: null,
    editedAt: null,
    status: 'open',
    lang,
  };
  return settleProposals(withApproval({ ...state, proposals: [...state.proposals, p] }, p, me, now));
}

/** Modifica e ripropone: le approvazioni ripartono da zero (resta solo quella di chi modifica). */
export function revise(
  state: AppState,
  id: Id,
  input: { items: ProposalItem[]; estimate: number | null; note: string },
  me: Id,
  lang: Lang,
  now = new Date().toISOString(),
): AppState {
  const old = state.proposals.find((p) => p.id === id);
  if (!old || old.status !== 'open') return state;
  const p: Proposal = { ...old, items: cleanItems(input.items), estimate: input.estimate, note: input.note.trim(), version: old.version + 1, editedBy: me, editedAt: now, lang };
  return settleProposals(withApproval({ ...state, proposals: state.proposals.map((x) => (x.id === id ? p : x)) }, p, me, now));
}

export function approve(state: AppState, id: Id, me: Id, now = new Date().toISOString()): AppState {
  const p = state.proposals.find((x) => x.id === id);
  if (!p || p.status !== 'open') return state;
  return settleProposals(withApproval(state, p, me, now));
}

export function withdraw(state: AppState, id: Id): AppState {
  return { ...state, proposals: state.proposals.map((p) => (p.id === id && p.status === 'open' ? { ...p, status: 'withdrawn' as const } : p)) };
}

/**
 * Quando tutti hanno accettato, la proposta diventa la lista della spesa.
 * Gira su ogni telefono: gli id fissi evitano doppioni se due telefoni lo fanno insieme.
 */
export function settleProposals(state: AppState): AppState {
  let next = state;
  for (const p of state.proposals) {
    if (p.status !== 'open' || state.members.length === 0 || waitingFor(next, p).length > 0) continue;
    const have = new Set(next.shopping.map((s) => s.id));
    const listed = new Set(next.shopping.filter((s) => !s.checked).map((s) => normalizeName(s.name)));
    const add = p.items
      .map((it, i) => ({ id: `${p.id}:${p.version}:${i}`, name: it.name, qty: it.qty, aisle: guessAisle(it.name), checked: false }))
      .filter((it) => {
        // Niente doppioni: né con la lista attuale né dentro la stessa proposta.
        const key = normalizeName(it.name);
        if (have.has(it.id) || listed.has(key)) return false;
        listed.add(key);
        return true;
      });
    next = {
      ...next,
      shopping: [...next.shopping, ...add],
      proposals: next.proposals.map((x) => (x.id === p.id ? { ...x, status: 'done' as const } : x)),
    };
  }
  return next;
}
