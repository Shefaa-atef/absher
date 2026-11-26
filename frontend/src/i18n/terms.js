// Shared vocabulary used across many screens.
export const CURRENCY = { ar: 'د.أ', en: 'JOD' };

export const BILL_STATUS = {
  pending_review: { ar: 'قيد المراجعة', en: 'In review' },
  open: { ar: 'منشورة', en: 'Published' },
  rejected: { ar: 'تحتاج إلى تعديل', en: 'Needs changes' },
  hidden: { ar: 'مخفية', en: 'Hidden' },
  other: { ar: 'غير منشورة', en: 'Not published' },
  reported: { ar: 'منشورة، وصلها بلاغ', en: 'Published, reported' },
};

export const REPORT_TYPE = {
  paid: { ar: 'دفعت الفاتورة', en: 'Bill paid' },
  partial: { ar: 'دفع جزئي', en: 'Partly paid' },
  false: { ar: 'معلومات غير صحيحة', en: 'Wrong information' },
};
