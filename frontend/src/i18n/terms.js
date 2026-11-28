// Shared vocabulary used across many screens.
export const CURRENCY = { ar: 'د.أ', en: 'JOD' };

export const BILL_STATUS = {
  draft: { ar: 'غير منشورة: تحتاج صورة مغطّاة', en: 'Not published: needs a covered photo' },
  open: { ar: 'منشورة', en: 'Published' },
  paid: { ar: 'مسدّدة', en: 'Paid' },
  withdrawn: { ar: 'أخفيتها', en: 'Taken down by you' },
  rejected: { ar: 'أزالها الفريق', en: 'Removed by the team' },
  other: { ar: 'غير منشورة', en: 'Not published' },
  reported: { ar: 'منشورة، وصلها بلاغ', en: 'Published, reported' },
};

export const REPORT_TYPE = {
  paid: { ar: 'دفعت الفاتورة', en: 'Bill paid' },
  partial: { ar: 'دفع جزئي', en: 'Partly paid' },
  false: { ar: 'معلومات غير صحيحة', en: 'Wrong information' },
};
