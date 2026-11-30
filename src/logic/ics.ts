import type { Member, Recurring, Task } from '../types';
import { addDays } from './dates';

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/** Spezza le righe a 75 caratteri come vuole lo standard iCalendar. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    parts.push(rest.slice(0, 75));
    rest = ' ' + rest.slice(75);
  }
  parts.push(rest);
  return parts.join('\r\n');
}

const compact = (d: string) => d.replace(/-/g, '');
const RRULE: Record<string, string> = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY' };

export function buildICS(tasks: Task[], recurring: Recurring[], members: Member[], calName: string, stamp = new Date()): string {
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const name = (id: string | null) => members.find((m) => m.id === id)?.name;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CasaComune//IT',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(calName)}`,
  ];
  for (const t of tasks) {
    if (t.completedAt || !t.due) continue;
    const who = name(t.assignee);
    lines.push(
      'BEGIN:VEVENT',
      `UID:task-${t.id}@casacomune`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(t.due)}`,
      `DTEND;VALUE=DATE:${compact(addDays(t.due, 1))}`,
      `SUMMARY:${esc(t.title + (who ? ` (${who})` : ''))}`,
    );
    if (t.notes) lines.push(`DESCRIPTION:${esc(t.notes)}`);
    if (t.repeat !== 'none' && !t.rotate) lines.push(`RRULE:FREQ=${RRULE[t.repeat]}`);
    lines.push('END:VEVENT');
  }
  for (const r of recurring) {
    const start = `${r.startMonth}-${String(r.day).padStart(2, '0')}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:rec-${r.id}@casacomune`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(addDays(start, 1))}`,
      `SUMMARY:${esc(`${r.type === 'uscita' ? '💸' : '💰'} ${r.description}`)}`,
      'RRULE:FREQ=MONTHLY',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Link «Aggiungi a Google Calendar» per un singolo compito. */
export function googleCalendarLink(t: Task): string | null {
  if (!t.due) return null;
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: t.title,
    dates: `${compact(t.due)}/${compact(addDays(t.due, 1))}`,
    details: t.notes || 'Dalla bacheca di CasaComune',
  });
  if (t.repeat !== 'none' && !t.rotate) p.set('recur', `RRULE:FREQ=${RRULE[t.repeat]}`);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
