/** Timezone helpers built on Intl only — no heavy date libraries needed. */

/** Offset of `tz` from UTC in minutes at a given instant (e.g. Asia/Kolkata → 330). */
export function tzOffsetMinutes(tz: string, at = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return Math.round((asUTC - at.getTime()) / 60_000);
}

/** "+05:30" style suffix for ISO strings. */
export function tzOffsetLabel(tz: string, at = new Date()) {
  const m = tzOffsetMinutes(tz, at);
  const sign = m >= 0 ? '+' : '-';
  const abs = Math.abs(m);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** Start/end of the user's local day, `offsetDays` from today, as UTC ISO strings. */
export function localDayRange(tz: string, offsetDays = 0, days = 1) {
  const offset = tzOffsetMinutes(tz);
  const localNow = new Date(Date.now() + offset * 60_000);
  const startLocal = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate() + offsetDays);
  const start = new Date(startLocal - offset * 60_000);
  const end = new Date(start.getTime() + days * 86_400_000 - 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

/** Current hour (0-23) in the user's timezone. */
export const localHour = (tz: string) =>
  Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));

/** Local YYYY-MM-DD for the user. */
export const localDate = (tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());

export const formatTime = (iso: string, tz: string) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));

export const formatDateTime = (iso: string, tz: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(iso));

/**
 * Parses an LLM-supplied datetime. If it has no "Z"/offset (e.g. "2026-12-24T11:00:00"),
 * it is interpreted in the user's timezone rather than the server's (UTC on Render).
 */
export function parseUserDateTime(input: string, tz: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(input.trim());
  return new Date(hasZone ? input : `${input.trim()}${tzOffsetLabel(tz)}`);
}
