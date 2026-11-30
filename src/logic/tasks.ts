import type { Id, Task } from '../types';
import { nextDue, today } from './dates';

/**
 * Completa un compito: lo sposta fra i completati e, se si ripete,
 * crea il prossimo (con la nuova data e, se a turno, la persona successiva).
 */
export function completeTask(
  tasks: Task[],
  taskId: Id,
  by: Id,
  memberIds: Id[],
  newId: () => string,
  now = new Date().toISOString(),
): Task[] {
  const t = tasks.find((x) => x.id === taskId);
  if (!t || t.completedAt) return tasks; // doppio clic: non fa nulla
  const done: Task = { ...t, completedAt: now, completedBy: by };
  const out = tasks.map((x) => (x.id === taskId ? done : x));
  if (t.repeat === 'none') return out;
  const base = t.due ?? today();
  let assignee = t.assignee;
  if (t.rotate && memberIds.length > 0) {
    const idx = assignee ? memberIds.indexOf(assignee) : -1;
    assignee = memberIds[(idx + 1) % memberIds.length];
  }
  out.push({
    ...t,
    id: newId(),
    due: nextDue(base, t.repeat),
    assignee,
    createdAt: now,
    completedAt: null,
    completedBy: null,
  });
  return out;
}

export function sortActive(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.due && b.due) return a.due.localeCompare(b.due);
    if (a.due) return -1;
    if (b.due) return 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function dueSoon(tasks: Task[], ref = today()): { overdue: Task[]; todayList: Task[] } {
  const active = tasks.filter((t) => !t.completedAt && t.due);
  return {
    overdue: active.filter((t) => t.due! < ref),
    todayList: active.filter((t) => t.due === ref),
  };
}

/** Compito creato da un altro nelle ultime 48 ore: mostra «Nuovo da …». */
export function isNewFromOthers(t: Task, me: Id, now = Date.now()): boolean {
  if (!t.createdBy || t.createdBy === me || t.completedAt) return false;
  const age = now - new Date(t.createdAt).getTime();
  return age >= 0 && age < 48 * 3_600_000;
}
