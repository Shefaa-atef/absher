// Sample data for the in-browser demo (VITE_DATA_SOURCE=local). Shapes match the API responses.
// Personal details on the printed bills are masked, as real uploads must be.
const DAY = 86400000;

const isoDate = (offsetDays) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);
const ago = (days) => new Date(Date.now() - days * DAY).toISOString();

export const DEMO_ADMIN_EMAIL = 'admin@absher.jo';
export const DEMO_OWNER_EMAIL = 'abu.mohammad@example.com';

export function seedState() {
  const profiles = [
    { id: 'u1', email: DEMO_OWNER_EMAIL, display_name: 'أبو محمد', city: 'الزرقاء', bio: '', is_admin: false, created_at: ago(40) },
    { id: 'u2', email: 'suha@example.com', display_name: 'سهى', city: 'عمّان', bio: '', is_admin: false, created_at: ago(30) },
    { id: 'u3', email: 'omar@example.com', display_name: 'عمر', city: 'إربد', bio: '', is_admin: false, created_at: ago(25) },
    { id: 'u4', email: 'um.yazan@example.com', display_name: 'أم يزن', city: 'عمّان', bio: '', is_admin: false, created_at: ago(20) },
    { id: 'u5', email: 'abu.khaled@example.com', display_name: 'أبو خالد', city: 'جرش', bio: '', is_admin: false, created_at: ago(18) },
    { id: 'u6', email: 'reem@example.com', display_name: 'ريم', city: 'السلط', bio: '', is_admin: false, created_at: ago(10) },
    { id: 'admin', email: DEMO_ADMIN_EMAIL, display_name: 'فريق أبشر', city: '', bio: '', is_admin: true, created_at: ago(60) },
  ];

  const bill = (fields, daysAgo, status = 'open') => ({
    currency: 'JOD',
    due_date: null,
    image_url: null,
    image_kind: null,
    status,
    created_at: ago(daysAgo),
    updated_at: ago(daysAgo),
    ...fields,
  });

  const bills = [
    bill({
      id: 'b1', requester_id: 'u1', category: 'electricity', biller_name: 'شركة الكهرباء الأردنية', reference: '123456789',
      amount_cents: 4280, due_date: isoDate(12), bio: 'أب لأربعة أطفال',
      story: 'أنا أب لأربعة أطفال، فقدت عملي منذ عدة أشهر، وأحاول حالياً إيجاد مصدر دخل ثابت. تراكمت عليّ بعض الالتزامات، وأصبحت فاتورة الكهرباء عبئاً يصعب عليّ تسديده في الوقت الحالي. أتمنى أن أتمكن من تجاوز هذه الفترة والعودة إلى الاستقرار.',
      doc: { customer: 'م. ع. ***', period: 'تشرين الأول', issued: isoDate(-20) },
    }, 2),
    bill({
      id: 'b2', requester_id: 'u2', category: 'water', biller_name: 'مياهنا', reference: '0412 7783 19',
      amount_cents: 1835, due_date: isoDate(18), bio: 'أم تعيل أسرتها',
      story: 'أعيل ابنتين بعد وفاة زوجي قبل عامين. أعمل في الخياطة من البيت، والدخل يكفي بالكاد للأكل والمواصلات. فاتورة المياه تراكمت لدورتين، وأخشى أن يُقطع الخط عنا.',
      doc: { customer: 'س. ح. ***', period: 'الدورة الرابعة', issued: isoDate(-14) },
    }, 3),
    bill({
      id: 'b3', requester_id: 'u3', category: 'education', biller_name: 'جامعة اليرموك', reference: '2019884213',
      amount_cents: 18600, due_date: isoDate(30), bio: 'طالب جامعي متعثر',
      story: 'أدرس هندسة الحاسوب في سنتي الأخيرة، وأعمل في توصيل الطلبات مساءً. والدي مريض ولا يستطيع العمل، وبقي عليّ قسط فصل واحد حتى أتمكن من التسجيل والتخرج. لا أريد أن أتوقف وقد اقتربت من النهاية.',
      doc: { customer: 'ع. ف. ***', period: 'الفصل الثاني', issued: isoDate(-10) },
    }, 4),
    bill({
      id: 'b4', requester_id: 'u4', category: 'medical', biller_name: 'مستشفى الجامعة الأردنية', reference: 'MED-55871204',
      amount_cents: 9450, bio: 'أم لطفل مريض بالربو',
      story: 'ابني يزن عمره ست سنوات ويعاني من ربو حاد، واحتاج إلى مراجعة طارئة وأدوية خلال الشهر الماضي. التأمين لا يغطي كامل المبلغ، وبقي علينا هذا الرصيد للمستشفى.',
      doc: { customer: 'ي. ر. ***', period: 'مراجعة طوارئ', issued: isoDate(-22) },
    }, 5),
    bill({
      id: 'b5', requester_id: 'u5', category: 'electricity', biller_name: 'شركة كهرباء محافظة إربد', reference: '778120034',
      amount_cents: 6320, due_date: isoDate(8), bio: 'متقاعد بلا دخل ثابت',
      story: 'أنا متقاعد وراتبي التقاعدي بسيط جداً، وأسكن مع زوجتي التي تحتاج إلى جهاز أكسجين يعمل على الكهرباء معظم اليوم. ارتفعت الفاتورة كثيراً هذا الشهر بسبب الجهاز والبرد.',
      doc: { customer: 'خ. م. ***', period: 'تشرين الأول', issued: isoDate(-16) },
    }, 6),
    bill({
      id: 'b6', requester_id: 'u6', category: 'rent', biller_name: 'مالك العقار', reference: 'إيصال 4471',
      amount_cents: 15000, due_date: isoDate(5), bio: 'عاطلة عن العمل منذ شهرين',
      story: 'كنت أعمل في محل ملابس وأُغلق المحل فجأة. أبحث عن عمل يومياً وقدّمت في أكثر من مكان. أعيش مع والدتي، ونحتاج إلى سداد إيجار هذا الشهر حتى لا نضطر إلى ترك البيت.',
      doc: { customer: 'ر. س. ***', period: 'هذا الشهر', issued: isoDate(-3) },
    }, 7),
    bill({
      id: 'b7', requester_id: 'u1', category: 'internet', biller_name: 'أورنج', reference: '0796 112 334',
      amount_cents: 2260, bio: 'أب يبحث عن عمل',
      story: 'أحتاج إلى خط الإنترنت لأن أولادي يدرسون عن بعد في بعض المواد، وأنا أستخدمه للتقديم على الوظائف. الفاتورة متأخرة شهرين.',
      doc: { customer: 'م. ع. ***', period: 'شهرين', issued: isoDate(-25) },
    }, 8),
    bill({
      id: 'b8', requester_id: 'u2', category: 'education', biller_name: 'مدرسة خاصة', reference: 'STD-20391',
      amount_cents: 7500, bio: 'أم تعيل أسرتها',
      story: 'رسوم الزي والكتب لابنتي الصغرى قبل بداية الفصل. لا أطلب الرسوم كاملة، فقط هذا المبلغ المتبقي.',
      doc: { customer: 'س. ح. ***', period: 'العام الدراسي', issued: isoDate(-8) },
    }, 9),
    bill({
      id: 'b9', requester_id: 'u5', category: 'water', biller_name: 'شركة مياه اليرموك', reference: '5520 0981 77',
      amount_cents: 3140, bio: 'متقاعد بلا دخل ثابت',
      story: 'فاتورة المياه للدورة الماضية. البيت قديم وكان فيه تسريب أصلحناه بعد أن ارتفعت الفاتورة.',
      doc: { customer: 'خ. م. ***', period: 'الدورة الثالثة', issued: isoDate(-40) },
    }, 12),
    bill({
      id: 'b10', requester_id: 'u6', category: 'phone', biller_name: 'زين', reference: '0791 553 208',
      amount_cents: 1450, bio: 'تبحث عن عمل',
      story: 'خط الهاتف هو الوسيلة الوحيدة التي يتواصل بها معي أصحاب العمل بعد المقابلات. أخشى أن يُقطع قبل أن يردّوا عليّ.',
      doc: { customer: 'ر. س. ***', period: 'تشرين الأول', issued: isoDate(-6) },
    }, 0, 'pending_review'),
  ];

  // One "paid" report puts b9 in the low-priority group; one "partly paid" report asks u1 to update b7.
  const reports = [
    { id: 'r1', bill_id: 'b9', type: 'paid', note: null, resolved: false, resolution: null, created_at: ago(1) },
    { id: 'r2', bill_id: 'b7', type: 'partial', note: 'دفعت 10 دنانير عبر تطبيق البنك', resolved: false, resolution: null, created_at: ago(2) },
  ];

  const notifications = [
    { id: 'n1', user_id: 'u1', bill_id: 'b7', kind: 'partial', read: false, created_at: ago(2) },
    { id: 'n2', user_id: 'u1', bill_id: 'b1', kind: 'approved', read: true, created_at: ago(2) },
  ];

  return { profiles, bills, reports, notifications, sessionUserId: null };
}
