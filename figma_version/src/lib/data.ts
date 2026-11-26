import type { Applicant, Bill, BillCategory, Report } from './types'
import { Zap, Droplets, GraduationCap, Stethoscope, Wifi, Home, FileText, type LucideIcon } from 'lucide-react'

export const CATEGORIES: { id: BillCategory; label: string; short: string; icon: LucideIcon }[] = [
  { id: 'electricity', label: 'فاتورة كهرباء', short: 'كهرباء', icon: Zap },
  { id: 'water', label: 'فاتورة مياه', short: 'مياه', icon: Droplets },
  { id: 'education', label: 'رسوم تعليمية', short: 'تعليم', icon: GraduationCap },
  { id: 'medical', label: 'فاتورة علاج', short: 'علاج', icon: Stethoscope },
  { id: 'telecom', label: 'فاتورة اتصالات', short: 'اتصالات', icon: Wifi },
  { id: 'rent', label: 'إيجار سكن', short: 'إيجار', icon: Home },
  { id: 'other', label: 'فاتورة أخرى', short: 'أخرى', icon: FileText },
]

export const catOf = (id: BillCategory) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[6]

export const COMPANIES: Record<BillCategory, string[]> = {
  electricity: ['شركة الكهرباء الأردنية', 'شركة توزيع الكهرباء', 'شركة كهرباء محافظة إربد'],
  water: ['مياهنا', 'شركة مياه اليرموك', 'شركة مياه العقبة'],
  education: ['الجامعة الأردنية', 'جامعة اليرموك', 'جامعة البلقاء التطبيقية', 'مدرسة خاصة'],
  medical: ['مستشفى البشير', 'مستشفى الجامعة الأردنية', 'مركز صحي خاص'],
  telecom: ['زين', 'أورنج', 'أمنية'],
  rent: ['مالك العقار'],
  other: ['أخرى'],
}

export const CITIES = ['عمّان', 'إربد', 'الزرقاء', 'السلط', 'الكرك', 'مادبا', 'العقبة', 'جرش', 'المفرق', 'معان']

const day = 86400000
const now = Date.now()

export const SEED_APPLICANTS: Applicant[] = [
  { id: 'u1', name: 'أبو محمد', phone: '0791234567', password: '123456', createdAt: now - 40 * day },
  { id: 'u2', name: 'سهى', phone: '0781234567', password: '123456', createdAt: now - 30 * day },
  { id: 'u3', name: 'عمر', phone: '0771234567', password: '123456', createdAt: now - 25 * day },
  { id: 'u4', name: 'أم يزن', phone: '0799876543', password: '123456', createdAt: now - 20 * day },
  { id: 'u5', name: 'أبو خالد', phone: '0795554433', password: '123456', createdAt: now - 18 * day },
  { id: 'u6', name: 'ريم', phone: '0786667788', password: '123456', createdAt: now - 10 * day },
]

type Seed = Omit<Bill, 'status' | 'createdAt' | 'updatedAt'> & { ago: number }

const seeds: Seed[] = [
  {
    id: 'b1', ownerId: 'u1', category: 'electricity', company: 'شركة الكهرباء الأردنية', reference: '123456789',
    amount: 42.8, dueDate: '2025-07-15', bio: 'أب لأربعة أطفال', city: 'الزرقاء',
    story: 'أنا أب لأربعة أطفال، فقدت عملي منذ عدة أشهر، وأحاول حالياً إيجاد مصدر دخل ثابت. تراكمت عليّ بعض الالتزامات، وأصبحت فاتورة الكهرباء عبئاً يصعب عليّ تسديده في الوقت الحالي. أتمنى أن أتمكن من تجاوز هذه الفترة والعودة إلى الاستقرار.',
    doc: { customer: 'م. ع. ***', period: 'أيار 2025', issued: '2025-06-02' }, ago: 2,
  },
  {
    id: 'b2', ownerId: 'u2', category: 'water', company: 'مياهنا', reference: '0412 7783 19',
    amount: 18.35, dueDate: '2025-07-20', bio: 'أم تعيل أسرتها', city: 'عمّان',
    story: 'أعيل ابنتين بعد وفاة زوجي قبل عامين. أعمل في الخياطة من البيت، والدخل يكفي بالكاد للأكل والمواصلات. فاتورة المياه تراكمت لدورتين، وأخشى أن يتم قطع الخط عنا في الصيف.',
    doc: { customer: 'س. ح. ***', period: 'الدورة الثانية 2025', issued: '2025-06-10' }, ago: 3,
  },
  {
    id: 'b3', ownerId: 'u3', category: 'education', company: 'جامعة اليرموك', reference: '2019884213',
    amount: 186.0, dueDate: '2025-08-01', bio: 'طالب جامعي متعثر', city: 'إربد',
    story: 'أدرس هندسة الحاسوب في سنتي الأخيرة، وأعمل في توصيل الطلبات مساءً. والدي مريض ولا يستطيع العمل، وبقي عليّ قسط فصل واحد حتى أتمكن من التسجيل والتخرج. لا أريد أن أتوقف وقد اقتربت من النهاية.',
    doc: { customer: 'ع. ف. ***', period: 'الفصل الصيفي 2025', issued: '2025-06-14' }, ago: 4,
  },
  {
    id: 'b4', ownerId: 'u4', category: 'medical', company: 'مستشفى الجامعة الأردنية', reference: 'MED-55871204',
    amount: 94.5, bio: 'أم لطفل مريض بالربو', city: 'عمّان',
    story: 'ابني يزن عمره ست سنوات ويعاني من ربو حاد، واحتاج إلى مراجعة طارئة وأدوية خلال الشهر الماضي. التأمين لا يغطي كامل المبلغ، وبقي علينا هذا الرصيد للمستشفى. نحاول أن نسدد التزاماتنا بقدر ما نستطيع.',
    doc: { customer: 'ي. ر. ***', period: 'مراجعة طوارئ', issued: '2025-06-05' }, ago: 5,
  },
  {
    id: 'b5', ownerId: 'u5', category: 'electricity', company: 'شركة كهرباء محافظة إربد', reference: '778120034',
    amount: 63.2, dueDate: '2025-07-12', bio: 'متقاعد بلا دخل ثابت', city: 'جرش',
    story: 'أنا متقاعد منذ سنوات وراتبي التقاعدي بسيط جداً، وأسكن مع زوجتي التي تحتاج إلى جهاز أكسجين يعمل على الكهرباء معظم اليوم. ارتفعت الفاتورة كثيراً هذا الشهر بسبب الجهاز والحر.',
    doc: { customer: 'خ. م. ***', period: 'حزيران 2025', issued: '2025-06-08' }, ago: 6,
  },
  {
    id: 'b6', ownerId: 'u6', category: 'rent', company: 'مالك العقار', reference: 'إيصال 4471',
    amount: 150.0, dueDate: '2025-07-05', bio: 'عاطلة عن العمل منذ شهرين', city: 'السلط',
    story: 'كنت أعمل في محل ملابس وأُغلق المحل فجأة. أبحث عن عمل يومياً وقدمت في أكثر من مكان. أعيش مع والدتي، ونحتاج إلى سداد إيجار هذا الشهر حتى لا نضطر إلى ترك البيت.',
    doc: { customer: 'ر. س. ***', period: 'تموز 2025', issued: '2025-06-28' }, ago: 7,
  },
  {
    id: 'b7', ownerId: 'u1', category: 'telecom', company: 'أورنج', reference: '0796 112 334',
    amount: 22.6, bio: 'أب يبحث عن عمل', city: 'الزرقاء',
    story: 'أحتاج إلى خط الإنترنت لأن أولادي يدرسون عن بعد في بعض المواد، وأنا أستخدمه للتقديم على الوظائف. الفاتورة متأخرة شهرين.',
    doc: { customer: 'م. ع. ***', period: 'أيار 2025', issued: '2025-06-01' }, ago: 8,
  },
  {
    id: 'b8', ownerId: 'u2', category: 'education', company: 'مدرسة خاصة', reference: 'STD-20391',
    amount: 75.0, bio: 'أم تعيل أسرتها', city: 'عمّان',
    story: 'رسوم الزي والكتب لابنتي الصغرى قبل بداية الفصل. لا أطلب الرسوم كاملة، فقط هذا المبلغ المتبقي.',
    doc: { customer: 'س. ح. ***', period: 'العام الدراسي 2025', issued: '2025-06-20' }, ago: 9,
  },
  {
    id: 'b9', ownerId: 'u5', category: 'water', company: 'شركة مياه اليرموك', reference: '5520 0981 77',
    amount: 31.4, bio: 'متقاعد بلا دخل ثابت', city: 'جرش',
    story: 'فاتورة المياه للدورة الماضية. البيت قديم وكان فيه تسريب أصلحناه بعد أن ارتفعت الفاتورة.',
    doc: { customer: 'خ. م. ***', period: 'الدورة الأولى 2025', issued: '2025-05-18' }, ago: 12,
  },
]

export const SEED_BILLS: Bill[] = seeds.map(({ ago, ...b }) => ({
  ...b,
  status: 'active',
  createdAt: now - ago * day,
  updatedAt: now - ago * day,
}))

// One bill reported as paid so the lower-priority group is visible in the prototype.
export const SEED_REPORTS: Report[] = [
  { id: 'r-seed-1', billId: 'b9', type: 'paid', createdAt: now - 1 * day, resolved: false },
  { id: 'r-seed-2', billId: 'b7', type: 'partial', note: 'دفعت 10 دنانير عبر تطبيق البنك', createdAt: now - 2 * day, resolved: false },
]

export const ADMIN = { email: 'admin@absher.jo', password: 'admin2025' }
