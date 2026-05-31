// Lightweight date helpers. We store ISO date strings (YYYY-MM-DD) for the
// `date` field and group the timeline by them.

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

// Half-open [from, to) range covering the calendar month that contains `d`.
export function monthRange(d: Date): { from: string; to: string; label: string } {
  const from = new Date(d.getFullYear(), d.getMonth(), 1);
  const to = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return {
    from: toISODate(from),
    to: toISODate(to),
    label: `${d.getFullYear()}年${d.getMonth() + 1}月`,
  };
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// Human-friendly label for a timeline date header (e.g. "今日", "昨日",
// or "5月3日 (土)").
export function formatDateHeader(iso: string): string {
  const today = todayISO();
  if (iso === today) return '今日';

  const d = parseISODate(iso);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (iso === toISODate(yesterday)) return '昨日';

  const wd = WEEKDAYS[d.getDay()];
  const sameYear = d.getFullYear() === new Date().getFullYear();
  const y = sameYear ? '' : `${d.getFullYear()}年`;
  return `${y}${d.getMonth() + 1}月${d.getDate()}日 (${wd})`;
}

export function parseISODate(iso: string): Date {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, day ?? 1);
}
