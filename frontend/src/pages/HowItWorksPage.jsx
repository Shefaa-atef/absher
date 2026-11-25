import { ArrowLeft, CircleCheck, FileText, HandCoins, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const principles = [
  {
    icon: FileText,
    title: 'تصفّح التفاصيل',
    text: 'تعرّف على الجهة والمبلغ والقصة التي اختار صاحب الفاتورة مشاركتها.',
  },
  {
    icon: HandCoins,
    title: 'ادفع لدى الجهة مباشرة',
    text: 'استخدم رقم الفاتورة في تطبيق البنك أو قناة الدفع التابعة لمزود الخدمة.',
  },
  {
    icon: ShieldCheck,
    title: 'لا أموال تمر عبر أبشر',
    text: 'أبشر منصة للاكتشاف فقط، ولا يجمع التبرعات أو يعالج المدفوعات.',
  },
];

export default function HowItWorksPage() {
  return (
    <section className="page how-page">
      <span className="page-kicker">واضح من البداية</span>
      <h1 className="page-title">كيف يعمل أبشر</h1>
      <p className="page-copy">
        نسهّل الوصول إلى معلومات الفاتورة. قرار المساعدة والسداد يبقى بينك وبين الجهة المصدرة.
      </p>
      <ol className="how-steps">
        {principles.map(({ icon: Icon, title, text }, index) => (
          <li key={title} className="panel">
            <span className="step-icon"><Icon size={20} aria-hidden="true" /></span>
            <span className="step-index" dir="ltr">0{index + 1}</span>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="how-safety" id="privacy">
        <CircleCheck size={21} aria-hidden="true" />
        <p>تحقق من اسم الجهة ورقم الفاتورة والمبلغ في قناة الدفع الرسمية قبل إتمام أي عملية.</p>
      </div>
      <Link to="/discover" className="button-primary how-cta">
        اكتشف الفواتير <ArrowLeft size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
