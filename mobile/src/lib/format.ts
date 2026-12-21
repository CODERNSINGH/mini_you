/** Display formatting helpers. */
export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

/** Long form: "just now", "5m ago". */
export const ago = (iso: string) => (timeAgo(iso) === 'now' ? 'just now' : `${timeAgo(iso)} ago`);

export function minutesUntil(iso: string) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
}

export function relativeStart(iso: string) {
  const m = minutesUntil(iso);
  if (m <= 0) return 'Now';
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60);
  return `in ${h}h ${m % 60 ? `${m % 60}m` : ''}`.trim();
}

export const firstName = (name?: string | null) => (name ?? '').split(' ')[0] || 'there';

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
