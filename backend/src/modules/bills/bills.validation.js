import { badRequest } from '../../utils/httpError.js';

export const CATEGORIES = ['electricity', 'water', 'gas', 'internet', 'phone', 'rent', 'medical', 'education', 'other'];
const MAX_AMOUNT_CENTS = 500000; // 5,000 JOD

// Checks the fields a bill owner submits (create and edit) and maps them to database columns.
export function validateBillInput(input) {
  const billerName = typeof input.billerName === 'string' ? input.billerName.trim() : '';
  if (billerName.length < 2 || billerName.length > 120) throw badRequest('billerName must be 2-120 characters');

  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0 || input.amountCents > MAX_AMOUNT_CENTS) {
    throw badRequest(`amountCents must be a positive integer up to ${MAX_AMOUNT_CENTS}`);
  }

  const reference = typeof input.reference === 'string' ? input.reference.trim() : '';
  if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) {
    throw badRequest('reference must be 4-30 characters and contain at least three digits');
  }

  const bio = typeof input.bio === 'string' ? input.bio.trim() : '';
  if (bio.length < 3 || bio.length > 40) throw badRequest('bio must be between 3 and 40 characters');

  const story = typeof input.story === 'string' ? input.story.trim() : '';
  if (story.length > 1000) throw badRequest('story must be at most 1000 characters');

  const category = input.category ?? 'other';
  if (!CATEGORIES.includes(category)) throw badRequest(`category must be one of: ${CATEGORIES.join(', ')}`);

  const dueDate = input.dueDate || null;
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw badRequest('dueDate must be YYYY-MM-DD');

  if (input.proofKind !== undefined && !['image', 'pdf'].includes(input.proofKind)) {
    throw badRequest('proofKind must be image or pdf');
  }

  return {
    biller_name: billerName,
    reference,
    bio,
    story: story || null,
    category,
    amount_cents: input.amountCents,
    currency: input.currency ?? 'JOD',
    due_date: dueDate,
  };
}
