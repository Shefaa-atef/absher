// Money is stored as integer cents everywhere (DB, API, UI state). Format only for display.
export function formatMoney(amountCents, currency = 'JOD', locale = undefined) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format((amountCents ?? 0) / 100);
}

// Plain number with two decimals ("42.80"); the currency word is printed separately.
export function formatAmount(amountCents) {
  return ((amountCents ?? 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const UNITS = [
  ['year', 365 * 24 * 60],
  ['month', 30 * 24 * 60],
  ['week', 7 * 24 * 60],
  ['day', 24 * 60],
  ['hour', 60],
  ['minute', 1],
];

// "قبل يومين" / "2 days ago", in the page language.
export function timeAgo(iso, lang = 'ar') {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  const formatter = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  if (Math.abs(minutes) < 1) return formatter.format(0, 'minute');
  for (const [unit, size] of UNITS) {
    if (Math.abs(minutes) >= size) return formatter.format(Math.round(minutes / size), unit);
  }
  return formatter.format(minutes, 'minute');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
