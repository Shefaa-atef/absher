import { useMemo } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Layers, BookOpen, Copy, Landmark, ShieldCheck, Flag, EyeOff, Plus, Upload, PenLine, Eye } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { jod } from '@/lib/format'
import { SwipeDeck } from '@/components/SwipeDeck'
import { goAddBill } from '@/components/Header'
import { Button } from '@/components/ui'

const STEPS = [
  { icon: Layers, title: 'اكتشف الفواتير', text: 'تصفّح الفواتير واحدة تلو الأخرى. اسحب يميناً إن أردت المساعدة، أو يساراً للتخطي.' },
  { icon: BookOpen, title: 'اقرأ الحكاية', text: 'خلف كل بطاقة قصة كتبها صاحبها بكلماته، تظهر عندما تضغط «اقرأ القصة».' },
  { icon: Copy, title: 'انسخ رقم الفاتورة', text: 'رقم الفاتورة ظاهر بوضوح على كل بطاقة، وتنسخه بضغطة واحدة.' },
  { icon: Landmark, title: 'سدّد مباشرة خارج أبشر', text: 'ادفع عبر تطبيق البنك أو إي فواتيركم. لا يمر أي مبلغ عبر أبشر.' },
]

export function Home() {
  const { feed, user, bills } = useStore()
  const { normal } = useMemo(() => feed(), []) // eslint-disable-line react-hooks/exhaustive-deps
  const active = bills.filter((b) => b.status === 'active')
  const total = active.reduce((s, b) => s + b.amount, 0)

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto grid max-w-[1360px] items-center gap-12 px-4 pb-16 pt-10 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:px-8 lg:py-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-muted">
            <span className="size-1.5 rounded-full bg-brown" />
            منصة أردنية لاكتشاف الفواتير
          </span>
          <h1 className="mt-7 text-[44px] font-bold leading-[1.2] tracking-[-0.01em] text-ink text-balance sm:text-[60px] lg:text-[76px]">
            فاتورة واحدة،
            <br />
            <span className="text-blue">فرق كبير.</span>
          </h1>
          <p className="mt-6 max-w-[520px] text-[18px] leading-[1.9] text-muted lg:text-[20px]">
            وراء كل فاتورة حكاية. اكتشف حكايات حقيقية وساعد أصحابها بتسديد فواتيرهم مباشرة.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => navigate('/discover')}>
              اكتشف الفواتير
              <ArrowLeft className="size-[18px]" strokeWidth={1.75} />
            </Button>
            <Button size="lg" variant="secondary" onClick={() => goAddBill(!!user)}>
              <Plus className="size-[18px]" strokeWidth={1.75} />
              أضف فاتورتك
            </Button>
          </div>
          <dl className="mt-14 flex gap-10 border-t border-line pt-7">
            <div>
              <dt className="text-[13px] text-muted">فواتير منشورة</dt>
              <dd className="num mt-1 text-2xl font-semibold">{active.length}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">مجموع المبالغ</dt>
              <dd className="mt-1 text-2xl font-semibold">
                <span className="num">{jod(total)}</span> <span className="text-base font-normal text-muted">د.أ</span>
              </dd>
            </div>
            <div className="hidden sm:block">
              <dt className="text-[13px] text-muted">بدون تسجيل</dt>
              <dd className="mt-1 text-2xl font-semibold">للزوار</dd>
            </div>
          </dl>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[420px] lg:me-0 lg:ms-auto"
        >
          <div className="absolute -inset-x-10 -inset-y-8 -z-0 hidden rounded-[40px] bg-sand/45 lg:block" />
          <div className="relative h-[640px]">
            <SwipeDeck normal={normal.slice(0, 6)} low={[]} compact keyboard={false} />
          </div>
          <p className="relative mt-4 text-center text-[13px] text-muted">جرّب سحب البطاقة يميناً أو يساراً</p>
        </motion.div>
      </section>

      {/* How it works */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1360px] px-4 py-20 lg:px-8 lg:py-28">
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-20">
            <div>
              <span className="text-[13px] font-medium text-brown">كيف يعمل</span>
              <h2 className="mt-3 text-[32px] font-semibold leading-[1.35] lg:text-[40px]">أربع خطوات، ولا شيء بينك وبين صاحب الفاتورة.</h2>
            </div>
            <ol className="grid gap-px overflow-hidden rounded-[24px] border border-line bg-line sm:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="bg-white p-7 lg:p-9">
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-2xl bg-cream text-blue">
                      <s.icon className="size-5" strokeWidth={1.6} />
                    </span>
                    <span className="num text-sm text-[#b5b6b0]">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-7 text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="mx-auto max-w-[1360px] px-4 py-20 lg:px-8 lg:py-24">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'لا نستقبل أي أموال', text: 'أبشر مساحة للاكتشاف فقط. الدفع يتم مباشرة لدى الجهة المصدرة للفاتورة.' },
            { icon: Flag, title: 'بلاغات تحافظ على الدقة', text: 'إن سدّدت فاتورة أو وجدت خطأً فيها، أبلغنا لتنتقل إلى آخر القائمة دون حذفها.' },
            { icon: EyeOff, title: 'كرامة وخصوصية', text: 'لا نطلب أسماء كاملة ولا أرقاماً وطنية. يختار صاحب الفاتورة ما يشاركه.' },
          ].map((p) => (
            <div key={p.title} className="rounded-[24px] border border-line bg-white p-7">
              <p.icon className="size-6 text-blue" strokeWidth={1.5} />
              <h3 className="mt-5 text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Applicant CTA */}
      <section className="mx-auto max-w-[1360px] px-4 pb-24 lg:px-8">
        <div className="grid items-center gap-10 overflow-hidden rounded-[28px] bg-ink p-8 text-white lg:grid-cols-[1.2fr_1fr] lg:p-14">
          <div>
            <span className="text-[13px] text-brown">لأصحاب الفواتير</span>
            <h2 className="mt-3 text-[30px] font-semibold leading-[1.4] lg:text-[40px]">عندك فاتورة صعب تسديدها؟</h2>
            <p className="mt-4 max-w-md text-[16px] leading-8 text-white/65">انشرها بخطوات بسيطة: صورة الفاتورة، تفاصيلها، وجملة تعرّف عن وضعك. سترى بطاقتك وهي تتشكّل أمامك.</p>
            <Button size="lg" className="mt-8 bg-white !text-ink hover:bg-cream" onClick={() => goAddBill(!!user)}>
              أضف فاتورتك
              <ArrowLeft className="size-[18px]" strokeWidth={1.75} />
            </Button>
          </div>
          <ol className="space-y-3">
            {[
              { i: Upload, t: 'ارفع صورة الفاتورة' },
              { i: PenLine, t: 'أدخل رقمها ومبلغها، واكتب نبذة وقصة' },
              { i: Eye, t: 'شاهد بطاقتك كما ستظهر للزوار، ثم انشرها' },
            ].map(({ i: I, t }, n) => (
              <li key={n} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-white/10">
                  <I className="size-[18px]" strokeWidth={1.6} />
                </span>
                <span className="text-[15px] text-white/85">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
