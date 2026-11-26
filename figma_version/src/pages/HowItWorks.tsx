import { useEffect } from 'react'
import { Layers, BookOpen, Copy, Landmark, Upload, FileText, PenLine, Eye, Send, CircleCheckBig, PieChart, ShieldAlert } from 'lucide-react'
import { navigate } from '@/lib/router'
import { Button } from '@/components/ui'

function Block({ eyebrow, title, items }: { eyebrow: string; title: string; items: { icon: typeof Layers; t: string; d: string }[] }) {
  return (
    <section className="grid gap-8 border-t border-line py-14 lg:grid-cols-[1fr_2fr] lg:gap-20 lg:py-20">
      <div>
        <span className="text-[13px] font-medium text-brown">{eyebrow}</span>
        <h2 className="mt-3 text-[28px] font-semibold leading-[1.4] lg:text-[34px]">{title}</h2>
      </div>
      <ol className="space-y-3">
        {items.map((s, n) => (
          <li key={s.t} className="flex gap-5 rounded-[20px] border border-line bg-white p-5 lg:p-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-cream text-blue">
              <s.icon className="size-5" strokeWidth={1.6} />
            </span>
            <div className="flex-1">
              <h3 className="flex items-baseline justify-between font-semibold">
                {s.t}
                <span className="num text-xs font-normal text-[#b5b6b0]">0{n + 1}</span>
              </h3>
              <p className="mt-1.5 text-[15px] leading-7 text-muted">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function HowItWorks() {
  useEffect(() => {
    if (window.location.hash.includes('privacy')) document.getElementById('privacy')?.scrollIntoView()
  }, [])
  return (
    <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
      <header className="py-16 lg:py-24">
        <h1 className="max-w-3xl text-[40px] font-bold leading-[1.25] lg:text-[60px]">كيف يعمل أبشر</h1>
        <p className="mt-5 max-w-2xl text-[18px] leading-[1.9] text-muted">
          أبشر يربط بين من يحتاج مساعدة في فاتورة، ومن يرغب في تسديدها. نحن لا نجمع الأموال ولا نعالج المدفوعات، بل نسهّل الوصول إلى معلومات الفاتورة.
        </p>
        <div className="mt-8 flex gap-3">
          <Button onClick={() => navigate('/discover')}>اكتشف الفواتير</Button>
          <Button variant="secondary" onClick={() => navigate('/create')}>أضف فاتورتك</Button>
        </div>
      </header>
      <Block
        eyebrow="للزوار — دون تسجيل"
        title="ساعد بفاتورة خلال دقيقة."
        items={[
          { icon: Layers, t: 'اكتشف الفواتير', d: 'اسحب البطاقة يميناً إن أردت المساعدة، ويساراً للتخطي. يمكنك أيضاً استخدام الأزرار أو أسهم لوحة المفاتيح.' },
          { icon: BookOpen, t: 'اقرأ الحكاية', d: 'النبذة القصيرة على البطاقة، والقصة الكاملة خلف زر «اقرأ القصة».' },
          { icon: Copy, t: 'انسخ رقم الفاتورة', d: 'رقم الفاتورة هو كل ما تحتاجه للدفع لدى الجهة المصدرة.' },
          { icon: Landmark, t: 'سدّد مباشرة خارج أبشر', d: 'عبر تطبيق البنك، المحفظة الإلكترونية، أو إي فواتيركم. تحقق من الاسم والمبلغ قبل الدفع.' },
        ]}
      />
      <Block
        eyebrow="لأصحاب الفواتير"
        title="انشر فاتورتك بخطوات بسيطة."
        items={[
          { icon: Upload, t: 'ارفع صورة الفاتورة', d: 'صورة واضحة أو ملف PDF. غطِّ رقمك الوطني وعنوانك التفصيلي قبل الرفع.' },
          { icon: FileText, t: 'أدخل تفاصيلها', d: 'التصنيف، الجهة المصدرة، رقم الفاتورة، والمبلغ بالدينار.' },
          { icon: PenLine, t: 'احكِ حكايتك', d: 'نبذة قصيرة تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة.' },
          { icon: Eye, t: 'شاهد المعاينة', d: 'ترى بطاقتك تماماً كما سيراها الزوار قبل النشر.' },
          { icon: Send, t: 'المراجعة والنشر', d: 'يراجع فريق أبشر الفاتورة قبل ظهورها. المراجعة لا تعني التحقق من صحة الفاتورة لدى الجهة المصدرة.' },
        ]}
      />
      <Block
        eyebrow="البلاغات"
        title="البلاغات ادعاءات، لا أدلة."
        items={[
          { icon: CircleCheckBig, t: 'دفعت الفاتورة', d: 'تنتقل الفاتورة إلى آخر قائمة الاكتشاف وتبقى محفوظة مع سجل البلاغات.' },
          { icon: PieChart, t: 'دفعت جزءاً منها', d: 'نرسل تنبيهاً لصاحب الفاتورة ليحدّث المبلغ، ولا نغيّر المبلغ تلقائياً.' },
          { icon: ShieldAlert, t: 'معلومات غير صحيحة', d: 'تنتقل الفاتورة إلى آخر القائمة ويراجعها فريق الإدارة، ويمكن استعادتها بعد المراجعة.' },
        ]}
      />
      <section id="privacy" className="border-t border-line py-14 lg:py-20">
        <h2 className="text-[28px] font-semibold">الخصوصية وشروط النشر</h2>
        <div className="mt-6 grid gap-4 text-[15px] leading-8 text-muted md:grid-cols-2">
          <p>معلومات الفاتورة المنشورة (الصورة، التصنيف، المبلغ، الرقم، النبذة والقصة) تكون علنية لكل الزوار. لا تنشر رقمك الوطني أو عنوانك التفصيلي أو رقم هاتفك.</p>
          <p>المحفوظات تُخزَّن على جهازك فقط. البلاغات مجهولة، ونمنع تكرار البلاغ نفسه ونحدّ من عدد البلاغات لكل متصفح لتقليل الإساءة.</p>
        </div>
      </section>
    </div>
  )
}
