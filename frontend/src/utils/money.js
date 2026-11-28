// JOD amounts are integer fils everywhere (database, data layer, UI state): 1 JOD = 1000 fils.
// Convert with string arithmetic only, so 1.234 JOD is exactly 1234 fils (no floating point).
export const MAX_AMOUNT_FILS = 5_000_000; // 5,000 JOD

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;
const toLatinDigit = (digit) => String(Math.max('٠١٢٣٤٥٦٧٨٩'.indexOf(digit), '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)));

// "42.8", "١٢٫٥", "1,250.750" -> fils, or null when it isn't a valid amount (up to 3 decimals,
// more than 0, at most 5,000 JOD).
export function parseJodToFils(text) {
  const clean = String(text ?? '')
    .trim()
    .replace(ARABIC_DIGITS, toLatinDigit)
    .replace(/[٫]/g, '.')
    .replace(/[,٬\s]/g, '');
  if (!/^\d{1,4}(\.\d{1,3})?$/.test(clean)) return null;
  const [whole, fraction = ''] = clean.split('.');
  const fils = Number(whole) * 1000 + Number(fraction.padEnd(3, '0'));
  return fils > 0 && fils <= MAX_AMOUNT_FILS ? fils : null;
}

// For prefilling the amount field: 42800 -> "42.8", 1234 -> "1.234", 5000 -> "5".
export function filsToInput(fils) {
  if (!Number.isInteger(fils) || fils < 0) return '';
  const whole = Math.floor(fils / 1000);
  const fraction = String(fils % 1000).padStart(3, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

// For display: 42800 -> "42.80", 1234 -> "1.234". Two decimals at least, three when needed.
export function formatAmount(fils) {
  const value = Number.isInteger(fils) ? fils : 0;
  return (value / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}
