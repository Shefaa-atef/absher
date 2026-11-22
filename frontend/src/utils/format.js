// Money is stored as integer cents everywhere (DB, API, UI state). Format only for display.
export function formatMoney(amountCents, currency = 'USD', locale = undefined) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format((amountCents ?? 0) / 100);
}
