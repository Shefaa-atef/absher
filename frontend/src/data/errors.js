// Error codes shared by both data sources. The database raises the same codes as its error
// message (supabase/migrations/20261128000400_pilot_functions.sql); pages show `error.localized`
// through txError() in the page language.
const MESSAGES = {
  'auth.required': { ar: 'سجّل الدخول أولاً.', en: 'Sign in first.' },
  'auth.admin_only': { ar: 'هذه الصفحة للإدارة فقط.', en: 'This page is for admins only.' },

  'bill.invalid.biller': { ar: 'اكتب اسم الجهة المصدرة للفاتورة.', en: 'Enter the biller’s name.' },
  'bill.invalid.reference': { ar: 'تحقق من رقم الفاتورة: يجب أن يحتوي على 3 أرقام على الأقل.', en: 'Check the bill number: it needs at least 3 digits.' },
  'bill.invalid.amount': { ar: 'أدخل مبلغاً صحيحاً حتى ثلاث منازل عشرية، وبحد أقصى 5,000 د.أ.', en: 'Enter an amount with up to three decimals, at most 5,000 JOD.' },
  'bill.invalid.bio': { ar: 'النبذة بين 3 و40 حرفاً.', en: 'The short line must be 3 to 40 characters.' },
  'bill.invalid.story': { ar: 'اختصر القصة إلى 1000 حرف.', en: 'Keep the story to 1000 characters.' },
  'bill.invalid.personal_number': { ar: 'احذف أرقام الهاتف أو الرقم الوطني من النبذة والقصة.', en: 'Remove phone or national ID numbers from the short line and story.' },
  'bill.invalid.category': { ar: 'اختر نوع الفاتورة.', en: 'Choose the bill type.' },
  'bill.invalid.due_date': { ar: 'تحقق من تاريخ السداد.', en: 'Check the due date.' },
  'bill.not_found': { ar: 'لم نجد هذه الفاتورة.', en: 'We couldn’t find this bill.' },
  'bill.locked': { ar: 'لا يمكن تعديل هذه الفاتورة الآن.', en: 'This bill can’t be edited now.' },
  'bill.rate': { ar: 'نشرت فواتير كثيرة اليوم. حاول غداً.', en: 'You’ve posted many bills today. Try again tomorrow.' },

  'photo.type': { ar: 'نقبل صور JPEG أو PNG فقط. ملفات PDF غير مقبولة حالياً: صوّر الفاتورة أو خذ لقطة شاشة.', en: 'Only JPEG or PNG photos. PDFs aren’t accepted yet: take a photo or a screenshot of the bill.' },
  'photo.too_large': { ar: 'حجم الصورة يجب ألا يتجاوز 15 ميغابايت.', en: 'The photo must be 15 MB or smaller.' },
  'photo.too_small': { ar: 'الصورة صغيرة جداً ولن تكون مقروءة. استخدم صورة أوضح.', en: 'The photo is too small to read. Use a clearer one.' },
  'photo.too_big_dimensions': { ar: 'أبعاد الصورة كبيرة جداً. صغّرها أو خذ لقطة شاشة.', en: 'The photo’s dimensions are too large. Shrink it or take a screenshot.' },
  'photo.unreadable': { ar: 'تعذّر فتح الصورة. جرّب صورة أخرى.', en: 'Couldn’t open this photo. Try another one.' },
  'photo.export_failed': { ar: 'تعذّر تجهيز الصورة. حاول مرة أخرى.', en: 'Couldn’t prepare the photo. Try again.' },
  'photo.upload_failed': { ar: 'تعذّر رفع الصورة. تحقق من الاتصال وحاول مجدداً.', en: 'Couldn’t upload the photo. Check your connection and try again.' },
  'photo.invalid': { ar: 'الصورة غير صالحة. ارفعها من جديد.', en: 'This photo isn’t valid. Upload it again.' },
  'photo.missing': { ar: 'لم تصل الصورة. ارفعها من جديد.', en: 'The photo didn’t arrive. Upload it again.' },
  'photo.in_use': { ar: 'هذه الصورة مستخدمة في فاتورة أخرى.', en: 'This photo is already used by another bill.' },
  'photo.required': { ar: 'أضف صورة مغطّاة البيانات قبل النشر.', en: 'Add a covered photo before publishing.' },

  'status.invalid': { ar: 'حالة غير معروفة.', en: 'Unknown status.' },
  'status.not_allowed': { ar: 'لا يمكن تغيير حالة الفاتورة بهذه الطريقة.', en: 'This bill’s status can’t be changed that way.' },

  'report.not_found': { ar: 'لم نجد هذا البلاغ.', en: 'We couldn’t find this report.' },
  'report.already_resolved': { ar: 'أُغلق هذا البلاغ مسبقاً.', en: 'This report is already closed.' },
  'report.invalid_resolution': { ar: 'لا يمكن إغلاق البلاغ بهذه الطريقة.', en: 'This report can’t be closed that way.' },
};

const CODES = Object.keys(MESSAGES).sort((a, b) => b.length - a.length);

export function appError(code, status = 400) {
  const error = new Error(code);
  error.code = code;
  error.status = status;
  error.localized = MESSAGES[code];
  return error;
}

// Turns a Supabase / PostgREST error into an app error when it carries one of our codes.
export function fromSupabase(error) {
  if (!error) return error;
  const code = CODES.find((key) => String(error.message ?? '').includes(key));
  if (code) return appError(code, code === 'bill.not_found' ? 404 : code.startsWith('auth.') ? 403 : 400);
  return error;
}
