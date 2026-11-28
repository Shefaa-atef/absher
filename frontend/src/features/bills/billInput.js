import { MAX_AMOUNT_FILS } from '../../utils/money.js';

// The checks on what an owner submits. The database repeats them (public._clean_bill_input in
// supabase/migrations/20261128000400_pilot_functions.sql), so keep the two in step.
export const CATEGORIES = ['electricity', 'water', 'gas', 'internet', 'phone', 'rent', 'medical', 'education', 'other'];

const toLatin = (text) => text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

// Phone and national ID numbers don't belong in the short line or the story: 9+ digits in a row,
// counting runs split by spaces, dots or dashes ("079 123 4567").
export function hasLongNumber(text) {
  return /\d{9,}/.test(toLatin(String(text ?? '')).replace(/(?<=\d)[\s.-]+(?=\d)/g, ''));
}

// Returns an error code from data/errors.js, or null when the input is fine.
export function checkBillInput(input) {
  const biller = String(input.billerName ?? '').trim();
  if (biller.length < 2 || biller.length > 120) return 'bill.invalid.biller';

  const reference = String(input.reference ?? '').trim();
  if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) return 'bill.invalid.reference';

  if (!Number.isInteger(input.amountFils) || input.amountFils < 1 || input.amountFils > MAX_AMOUNT_FILS) return 'bill.invalid.amount';

  const bio = String(input.bio ?? '').trim();
  if (bio.length < 3 || bio.length > 40) return 'bill.invalid.bio';
  const story = String(input.story ?? '').trim();
  if (story.length > 1000) return 'bill.invalid.story';
  if (hasLongNumber(bio) || hasLongNumber(story)) return 'bill.invalid.personal_number';

  if (!CATEGORIES.includes(input.category ?? 'other')) return 'bill.invalid.category';
  if (input.dueDate && !isCalendarDate(input.dueDate)) return 'bill.invalid.due_date';
  return null;
}

// "2026-02-31" is not a date, even though Date() would roll it over to March.
function isCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// Database column names, as the bill appears in the data layer.
export function toBillFields(input) {
  return {
    biller_name: String(input.billerName).trim(),
    reference: String(input.reference).trim(),
    bio: String(input.bio).trim(),
    story: String(input.story ?? '').trim() || null,
    category: input.category ?? 'other',
    amount_fils: input.amountFils,
    currency: 'JOD',
    due_date: input.dueDate || null,
  };
}
