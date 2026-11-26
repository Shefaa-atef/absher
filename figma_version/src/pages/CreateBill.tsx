import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight, ArrowLeft, X, UploadCloud, Camera, Crop, RefreshCcw, Trash2, EyeOff, Check, PenLine, ShieldCheck, Globe, Clock, LayoutDashboard, Plus,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { CATEGORIES, COMPANIES, catOf } from '@/lib/data'
import { jod } from '@/lib/format'
import type { Bill, BillCategory } from '@/lib/types'
import { BillCard, type CardBill } from '@/components/BillCard'
import { BillImage } from '@/components/BillImage'
import { StoryPanel } from '@/components/StoryPanel'
import { CropModal } from '@/components/CropModal'
import { Button, Field, Logo, inputCls, cx } from '@/components/ui'

interface Draft {
  image?: string
  imageKind?: 'image' | 'pdf'
  fileName?: string
  category?: BillCategory
  company: string
  reference: string
  amount: string
  dueDate: string
  confirmed: boolean
  bio: string
  story: string
  agreed: boolean
}

const EMPTY: Draft = { company: '', reference: '', amount: '', dueDate: '', confirmed: false, bio: '', story: '', agreed: false }
const STEPS = ['الفاتورة', 'التفاصيل', 'الحكاية', 'المعاينة', 'النشر']
const BIO_EXAMPLES = ['أب لأربعة أطفال', 'أم تعيل أسرتها', 'طالب جامعي متعثر', 'عاطل عن العمل', 'متقاعد بلا دخل ثابت']
const DRAFT_KEY = 'absher:draft'

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

function validate(step: number, d: Draft) {
  const e: Record<string, string> = {}
  if (step === 0 && !d.image) e.image = 'ارفع صورة الفاتورة أو ملف PDF للمتابعة.'
  if (step === 1) {
    if (!d.category) e.category = 'اختر نوع الفاتورة.'
    if (d.company.trim().length < 2) e.company = 'اكتب اسم الجهة المصدرة للفاتورة.'
    const ref = d.reference.trim()
    if (!ref) e.reference = 'رقم الفاتورة ضروري، فهو ما سيستخدمه الزائر للدفع.'
    else if (ref.length < 4 || ref.length > 30 || (ref.match(/\d/g)?.length ?? 0) < 3) e.reference = 'تحقق من الرقم: يجب أن يحتوي على 3 أرقام على الأقل.'
    const a = Number(d.amount)
    if (!d.amount) e.amount = 'أدخل المبلغ المستحق.'
    else if (!/^\d+(\.\d{1,3})?$/.test(d.amount) || a <= 0) e.amount = 'أدخل مبلغاً صحيحاً، مثلاً 42.80'
    else if (a > 5000) e.amount = 'الحد الأعلى للفاتورة 5,000 د.أ'
    if (!d.confirmed) e.confirmed = 'أكّد أن المعلومات مطابقة للفاتورة.'
  }
  if (step === 2) {
    if (d.bio.trim().length < 3) e.bio = 'اكتب نبذة قصيرة تعرّف عن وضعك.'
    else if (d.bio.length > 40) e.bio = 'النبذة طويلة قليلاً. حاول اختصارها.'
    if (d.story.trim().length < 40) e.story = 'شاركنا قصتك في جملتين على الأقل.'
  }
  if (step === 4 && !d.agreed) e.agreed = 'يجب الموافقة على شروط النشر والخصوصية.'
  return e
}

export function CreateBill({ editId }: { editId?: string }) {
  const store = useStore()
  const { user } = store
  const editing = editId ? store.bills.find((b) => b.id === editId && b.ownerId === user?.id) : undefined

  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [d, setD] = useState<Draft>(() => {
    if (editing)
      return {
        ...EMPTY,
        image: editing.image,
        imageKind: editing.imageKind ?? 'image',
        category: editing.category,
        company: editing.company,
        reference: editing.reference,
        amount: String(editing.amount),
        dueDate: editing.dueDate ?? '',
        bio: editing.bio,
        story: editing.story,
        // Seeded bills have no upload — reuse their facsimile.
        ...(editing.image ? {} : { image: 'doc' }),
      }
    try {
      return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}') }
    } catch {
      return EMPTY
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [storyOpen, setStoryOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState<Bill | null>(null)

  useEffect(() => {
    if (!user) navigate(`/auth?next=${editId ? `/edit/${editId}` : '/create'}`)
  }, [user, editId])

  useEffect(() => {
    if (editing) return
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d))
    } catch {
      /* large images may exceed quota — draft persistence is best-effort */
    }
  }, [d, editing])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((p) => ({ ...p, [k]: v }))
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: '' }))
  }

  const card: CardBill & { story: string } = useMemo(
    () => ({
      category: d.category ?? 'electricity',
      company: d.company || 'الجهة المصدرة',
      reference: d.reference.trim(),
      amount: Number(d.amount) || 0,
      bio: d.bio.trim(),
      story: d.story.trim(),
      image: d.image === 'doc' ? undefined : (d.image ?? ''),
      imageKind: d.imageKind,
      doc: editing?.doc ?? { customer: '***', period: '—', issued: '—' },
      dueDate: d.dueDate,
    }),
    [d, editing],
  )

  const go = (to: number) => {
    if (to > step) {
      for (let s = step; s < to; s++) {
        const e = validate(s, d)
        if (Object.values(e).some(Boolean)) {
          setErrors(e)
          if (s !== step) setStep(s)
          return
        }
      }
    }
    setErrors({})
    setDir(to > step ? 1 : -1)
    setStep(to)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const publish = () => {
    const e = validate(4, d)
    if (e.agreed) return setErrors(e)
    setSubmitting(true)
    setTimeout(() => {
      const payload = {
        category: d.category!,
        company: d.company.trim(),
        reference: d.reference.trim(),
        amount: Math.round(Number(d.amount) * 1000) / 1000,
        dueDate: d.dueDate || undefined,
        bio: d.bio.trim(),
        story: d.story.trim(),
        image: d.image === 'doc' ? undefined : d.image,
        imageKind: d.imageKind,
        city: '',
      }
      if (editing) {
        store.updateBill(editing.id, payload)
        setDone({ ...editing, ...payload })
      } else {
        setDone(store.createBill(payload))
        sessionStorage.removeItem(DRAFT_KEY)
      }
      setSubmitting(false)
    }, 900)
  }

  if (!user) return null
  if (editId && !editing)
    return (
      <div className="grid min-h-dvh place-items-center px-4 text-center">
        <div>
          <h1 className="text-2xl font-semibold">لا يمكن تعديل هذه الفاتورة</h1>
          <p className="mt-2 text-muted">قد تكون الفاتورة غير موجودة أو تابعة لحساب آخر.</p>
          <Button className="mt-6" onClick={() => navigate('/me')}>فواتيري</Button>
        </div>
      </div>
    )

  if (done) return <Success bill={done} edited={!!editing} onAnother={() => (setDone(null), setD(EMPTY), setStep(0))} />

  const showSidePreview = step < 3

  return (
    <div className="min-h-dvh">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-4 lg:h-[72px] lg:px-8">
          <button onClick={() => navigate('/')} className="shrink-0" aria-label="الرئيسية">
            <Logo className="h-8 lg:h-9" />
          </button>
          <Progress step={step} onJump={(i) => i < step && go(i)} />
          <button
            onClick={() => navigate(editing ? '/me' : '/')}
            className="ms-auto flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-muted hover:bg-ink/5 hover:text-ink"
          >
            <X className="size-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">{editing ? 'إلغاء' : 'حفظ والخروج'}</span>
          </button>
        </div>
        <div className="h-[3px] bg-line/60 lg:hidden">
          <motion.div className="h-full bg-blue" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </header>

      <div
        className={cx(
          'mx-auto grid max-w-[1280px] gap-12 px-4 pb-32 pt-8 lg:px-8 lg:pb-16 lg:pt-14',
          showSidePreview && 'lg:grid-cols-[1fr_400px] xl:gap-20',
        )}
      >
        <div className={cx('min-w-0', !showSidePreview && 'mx-auto w-full max-w-[980px]')}>
          <p className="mb-3 text-[13px] text-muted lg:hidden">
            الخطوة <span className="num">{step + 1}</span> من <span className="num">{STEPS.length}</span>
          </p>
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: dir * -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * 24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 && <StepUpload d={d} set={set} setD={setD} error={errors.image} />}
              {step === 1 && <StepDetails d={d} set={set} errors={errors} />}
              {step === 2 && <StepStory d={d} set={set} errors={errors} />}
              {step === 3 && <StepPreview card={card} onStory={() => setStoryOpen(true)} onEdit={go} />}
              {step === 4 && <StepPublish d={d} card={card} set={set} error={errors.agreed} editing={!!editing} onEdit={go} />}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:mt-12 lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto flex max-w-[1280px] items-center gap-3">
              {step > 0 && (
                <Button variant="secondary" size="lg" onClick={() => go(step - 1)} className="px-5">
                  <ArrowRight className="size-[18px]" strokeWidth={1.75} />
                  <span className="hidden sm:inline">رجوع</span>
                </Button>
              )}
              {step < 4 ? (
                <Button size="lg" className="flex-1 lg:flex-none lg:min-w-[200px]" onClick={() => go(step + 1)}>
                  {step === 3 ? 'متابعة للنشر' : 'التالي'}
                  <ArrowLeft className="size-[18px]" strokeWidth={1.75} />
                </Button>
              ) : (
                <Button size="lg" className="flex-1 lg:flex-none lg:min-w-[220px]" onClick={publish} disabled={submitting}>
                  {submitting ? 'جارٍ الإرسال…' : editing ? 'حفظ التعديلات' : 'انشر فاتورتي'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {showSidePreview && (
          <aside className="hidden lg:block">
            <div className="sticky top-[104px]">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-medium">معاينة مباشرة</span>
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="size-1.5 animate-pulse rounded-full bg-blue" />
                  تتحدث أثناء الكتابة
                </span>
              </div>
              <div className="h-[600px]">
                <BillCard bill={card} compact onReadStory={() => setStoryOpen(true)} />
              </div>
            </div>
          </aside>
        )}
      </div>

      <StoryPanel bill={card} open={storyOpen} onClose={() => setStoryOpen(false)} />
    </div>
  )
}
function Progress({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  return (
    <ol className="mx-auto hidden items-center gap-2 lg:flex">
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <button
            onClick={() => onJump(i)}
            disabled={i >= step}
            className={cx('flex items-center gap-2 rounded-full py-1.5 pe-3 ps-1.5 text-sm transition', i === step ? 'bg-white shadow-card' : '', i < step && 'hover:bg-white/70')}
          >
            <span
              className={cx(
                'grid size-6 place-items-center rounded-full text-xs num',
                i < step ? 'bg-blue text-white' : i === step ? 'bg-ink text-white' : 'bg-[#ebe9e4] text-muted',
              )}
            >
              {i < step ? <Check className="size-3.5" strokeWidth={2.5} /> : i + 1}
            </span>
            <span className={i === step ? 'font-medium text-ink' : 'text-muted'}>{s}</span>
          </button>
          {i < STEPS.length - 1 && <span className={cx('h-px w-6', i < step ? 'bg-blue/40' : 'bg-line')} />}
        </li>
      ))}
    </ol>
  )
}

function StepHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-8 lg:mb-10">
      <h1 className="text-[30px] font-bold leading-[1.3] lg:text-[40px]">{title}</h1>
      <p className="mt-3 max-w-xl text-[16px] leading-8 text-muted lg:text-[17px]">{text}</p>
    </div>
  )
}

type SetFn = <K extends keyof Draft>(k: K, v: Draft[K]) => void

const downscale = (dataUrl: string, max = 1600) =>
  new Promise<string>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = img.width * s
      c.height = img.height * s
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.86))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })

function StepUpload({ d, set, setD, error }: { d: Draft; set: SetFn; setD: React.Dispatch<React.SetStateAction<Draft>>; error?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fileError, setFileError] = useState('')
  const [crop, setCrop] = useState<string | null>(null)

  const handle = (f?: File) => {
    if (!f) return
    setFileError('')
    const pdf = f.type === 'application/pdf'
    if (!pdf && !f.type.startsWith('image/')) return setFileError('نقبل الصور (JPG, PNG, HEIC) أو ملفات PDF فقط.')
    if (f.size > 10 * 1024 * 1024) return setFileError('حجم الملف أكبر من 10 ميغابايت.')
    setBusy(true)
    const r = new FileReader()
    r.onload = async () => {
      const url = pdf ? `pdf:${f.name}` : await downscale(r.result as string)
      setD((p) => ({ ...p, image: url, imageKind: pdf ? 'pdf' : 'image', fileName: f.name }))
      setBusy(false)
    }
    r.onerror = () => (setBusy(false), setFileError('تعذّرت قراءة الملف، حاول مرة أخرى.'))
    r.readAsDataURL(f)
  }

  const hasImage = !!d.image
  const isUpload = hasImage && d.image !== 'doc'

  return (
    <div>
      <StepHead title="خلّينا نبدأ بفاتورتك" text="ارفع صورة واضحة للفاتورة التي تحتاج مساعدة في تسديدها." />

      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => (handle(e.target.files?.[0]), (e.target.value = ''))} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => (handle(e.target.files?.[0]), (e.target.value = ''))} />

      {!hasImage ? (
        <div
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => (e.preventDefault(), setOver(false), handle(e.dataTransfer.files[0]))}
          className={cx(
            'flex flex-col items-center rounded-[24px] border-2 border-dashed px-6 py-14 text-center transition lg:py-20',
            over ? 'border-blue bg-blue/[0.04]' : error ? 'border-[#d9b3a8] bg-white' : 'border-[#dcd8d0] bg-white',
          )}
        >
          <motion.span animate={{ y: over ? -4 : 0 }} className="grid size-16 place-items-center rounded-2xl bg-cream text-blue">
            <UploadCloud className="size-7" strokeWidth={1.5} />
          </motion.span>
          <h3 className="mt-6 text-lg font-semibold">{busy ? 'جارٍ تجهيز الصورة…' : over ? 'أفلت الملف هنا' : 'اسحب صورة الفاتورة إلى هنا'}</h3>
          <p className="mt-2 text-sm text-muted">صور أو PDF، حتى 10 ميغابايت</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => input.current?.click()} disabled={busy}>
              <UploadCloud className="size-[18px]" strokeWidth={1.75} />
              اختر ملفاً
            </Button>
            <Button variant="secondary" className="lg:hidden" onClick={() => camera.current?.click()} disabled={busy}>
              <Camera className="size-[18px]" strokeWidth={1.75} />
              التقط صورة
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 rounded-[24px] border border-line bg-white p-4 sm:grid-cols-[200px_1fr] sm:p-5">
          <BillImage bill={{ ...EMPTY_BILL, image: isUpload ? d.image : undefined, imageKind: d.imageKind, company: d.company || 'الجهة المصدرة' }} className="aspect-[4/5] rounded-2xl" />
          <div className="flex flex-col">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e7efe8] px-2.5 py-1 text-xs font-medium text-[#3c6b4a]">
              <Check className="size-3.5" strokeWidth={2.25} />
              تم رفع الملف
            </span>
            <p className="mt-3 truncate text-[15px] font-medium">{d.fileName ?? 'صورة الفاتورة'}</p>
            <p className="mt-1 text-sm leading-6 text-muted">تأكد أن المبلغ ورقم الفاتورة واضحان في الصورة.</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              {isUpload && d.imageKind === 'image' && (
                <Button variant="secondary" size="sm" onClick={() => setCrop(d.image!)}>
                  <Crop className="size-4" strokeWidth={1.75} />
                  قص وضبط
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
                <RefreshCcw className="size-4" strokeWidth={1.75} />
                استبدال
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setD((p) => ({ ...p, image: undefined, fileName: undefined }))}>
                <Trash2 className="size-4" strokeWidth={1.75} />
                إزالة
              </Button>
            </div>
          </div>
        </div>
      )}
      {(error || fileError) && <p className="mt-3 text-sm text-[#9a4a3a]">{fileError || error}</p>}

      <div className="mt-6 rounded-[20px] bg-sand/45 p-5">
        <h4 className="flex items-center gap-2 text-[15px] font-semibold">
          <EyeOff className="size-[18px] text-[#86603f]" strokeWidth={1.75} />
          قبل الرفع، غطِّ هذه المعلومات
        </h4>
        <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm text-[#5d5f5a] sm:grid-cols-2">
          {['الرقم الوطني', 'العنوان التفصيلي للسكن', 'رقم الهاتف', 'الاسم الكامل (يكفي الاسم الأول)'].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="size-1 rounded-full bg-brown" />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-muted">أبقِ رقم الفاتورة والمبلغ واسم الجهة المصدرة ظاهرة.</p>
      </div>

      <CropModal src={crop} onClose={() => setCrop(null)} onApply={(url) => (set('image', url), setCrop(null))} />
    </div>
  )
}

const EMPTY_BILL = { category: 'other' as BillCategory, company: '', reference: '', amount: 0 }

function StepDetails({ d, set, errors }: { d: Draft; set: SetFn; errors: Record<string, string> }) {
  return (
    <div>
      <StepHead title="تفاصيل الفاتورة" text="انقل المعلومات كما تظهر على فاتورتك تماماً. سيستخدم الزائر هذه المعلومات للدفع مباشرة." />
      <div className="space-y-8">
        <div>
          <span className="mb-3 block text-[15px] font-semibold">نوع الفاتورة</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CATEGORIES.map((c) => {
              const on = d.category === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => (set('category', c.id), !COMPANIES[c.id].includes(d.company) && set('company', COMPANIES[c.id].length === 1 ? COMPANIES[c.id][0] : ''))}
                  aria-pressed={on}
                  className={cx(
                    'flex h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-start text-sm transition',
                    on ? 'border-blue bg-blue/[0.04] font-medium text-blue ring-4 ring-blue/10' : 'border-line bg-white hover:border-[#d6d3cc]',
                  )}
                >
                  <c.icon className="size-5" strokeWidth={1.6} />
                  {c.short}
                </button>
              )
            })}
          </div>
          {errors.category && <span className="mt-2 block text-[13px] text-[#9a4a3a]">{errors.category}</span>}
        </div>

        <Field label="الجهة المصدرة" error={errors.company}>
          <input className={inputCls} list="companies" value={d.company} onChange={(e) => set('company', e.target.value)} placeholder="مثلاً: شركة الكهرباء الأردنية" />
          <datalist id="companies">{(d.category ? COMPANIES[d.category] : Object.values(COMPANIES).flat()).map((c) => <option key={c} value={c} />)}</datalist>
        </Field>

        <div className={cx('rounded-[24px] border bg-white p-5 lg:p-6', errors.reference ? 'border-[#e3c4bb]' : 'border-line')}>
          <Field
            label="رقم الفاتورة / رقم الدفع"
            error={errors.reference}
            hint="هذا أهم حقل. انسخه حرفياً من الفاتورة — لن نستخرجه من الصورة تلقائياً."
          >
            <input
              dir="ltr"
              inputMode="text"
              autoComplete="off"
              className={cx(inputCls, 'num h-16 text-right text-[24px] font-semibold tracking-wider')}
              value={d.reference}
              onChange={(e) => set('reference', e.target.value.slice(0, 30))}
              placeholder="123456789"
            />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="المبلغ المستحق" error={errors.amount}>
            <div className="relative">
              <input
                dir="ltr"
                inputMode="decimal"
                className={cx(inputCls, 'num pe-14 text-right text-[20px] font-semibold')}
                value={d.amount}
                onChange={(e) => set('amount', e.target.value.replace(/[^\d.]/g, ''))}
                placeholder="0.00"
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted">د.أ</span>
            </div>
          </Field>
          <Field label="تاريخ الاستحقاق" aside={<span className="text-xs text-muted">اختياري</span>}>
            <input type="date" className={cx(inputCls, 'num')} value={d.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </Field>
        </div>

        <label className={cx('flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition', d.confirmed ? 'border-blue/40 bg-blue/[0.03]' : errors.confirmed ? 'border-[#e3c4bb] bg-white' : 'border-line bg-white')}>
          <Checkbox checked={d.confirmed} onChange={(v) => set('confirmed', v)} />
          <span className="text-[15px] leading-7">
            راجعت رقم الفاتورة <span dir="ltr" className="num font-semibold">{d.reference || '—'}</span> والمبلغ{' '}
            <span className="num font-semibold">{d.amount ? jod(Number(d.amount) || 0) : '—'}</span> د.أ، وهما مطابقان للفاتورة.
            {errors.confirmed && <span className="mt-1 block text-[13px] text-[#9a4a3a]">{errors.confirmed}</span>}
          </span>
        </label>
      </div>
    </div>
  )
}

function StepStory({ d, set, errors }: { d: Draft; set: SetFn; errors: Record<string, string> }) {
  const w = words(d.bio)
  return (
    <div>
      <StepHead title="احكيلنا حكايتك" text="حقلان فقط: نبذة قصيرة تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة." />
      <div className="space-y-10">
        <div>
          <Field
            label="نبذة قصيرة"
            error={errors.bio}
            hint="عرّف عن وضعك بكلمات بسيطة. هذه العبارة ستظهر على بطاقة فاتورتك."
            aside={<span className={cx('num text-xs', w > 7 ? 'text-[#8a5a2b]' : 'text-muted')}>{w} / 3–7 كلمات</span>}
          >
            <input className={cx(inputCls, 'h-14 text-[18px] font-medium')} value={d.bio} maxLength={40} onChange={(e) => set('bio', e.target.value)} placeholder="مثلاً: أب لأربعة أطفال" />
          </Field>
          <div className="mt-3 flex flex-wrap gap-2">
            {BIO_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => set('bio', ex)}
                className={cx('rounded-full border px-3 py-1.5 text-[13px] transition', d.bio === ex ? 'border-ink bg-ink text-white' : 'border-line bg-white text-[#555852] hover:border-[#d6d3cc]')}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <Field
          label="احكِ قصتك"
          error={errors.story}
          hint="شارك ظروفك بالطريقة التي تناسبك. ستظهر قصتك عندما يضغط الزائر على اقرأ القصة."
          aside={<span className="num text-xs text-muted">{d.story.length} / 1500</span>}
        >
          <textarea
            rows={9}
            maxLength={1500}
            className="w-full resize-y rounded-[16px] border border-line bg-white px-5 py-4 text-[17px] leading-[1.95] outline-none transition placeholder:text-[#a3a59f] focus:border-blue focus:ring-4 focus:ring-blue/10"
            value={d.story}
            onChange={(e) => set('story', e.target.value)}
            placeholder="احكِ لنا عن ظروفك وسبب حاجتك للمساعدة..."
          />
        </Field>
        <p className="flex items-start gap-2 text-[13px] leading-6 text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue" strokeWidth={1.75} />
          لا تحتاج إلى ذكر تفاصيل صحية أو عائلية لا ترغب بمشاركتها. شارك ما تراه مناسباً فقط.
        </p>
      </div>
    </div>
  )
}

function StepPreview({ card, onStory, onEdit }: { card: CardBill & { story: string }; onStory: () => void; onEdit: (s: number) => void }) {
  return (
    <div>
      <StepHead title="هيك رح تظهر فاتورتك" text="هذه بطاقتك تماماً كما يراها الزوار. جرّب الضغط على «اقرأ القصة»." />
      <div className="relative">
        <div className="absolute inset-0 hidden translate-y-5 scale-[0.955] rounded-[24px] border border-line bg-white/70 lg:block" />
        <div className="relative mx-auto h-[620px] max-w-[420px] lg:h-[560px] lg:max-w-none">
          <BillCard bill={card} onReadStory={onStory} onBookmark={() => {}} onReport={() => {}} />
        </div>
      </div>
      <div className="mt-10 grid gap-2.5 sm:grid-cols-3">
        {[
          { t: 'صورة الفاتورة', s: 0 },
          { t: 'التفاصيل والرقم', s: 1 },
          { t: 'النبذة والقصة', s: 2 },
        ].map((x) => (
          <button key={x.s} onClick={() => onEdit(x.s)} className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3.5 text-[15px] transition hover:border-[#d6d3cc]">
            {x.t}
            <span className="flex items-center gap-1.5 text-[13px] text-blue">
              <PenLine className="size-4" strokeWidth={1.75} />
              تعديل
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function StepPublish({ d, card, set, error, editing, onEdit }: { d: Draft; card: CardBill; set: SetFn; error?: string; editing: boolean; onEdit: (s: number) => void }) {
  const rows: [string, React.ReactNode, number][] = [
    ['النوع', catOf(card.category).label, 1],
    ['الجهة', card.company, 1],
    ['رقم الفاتورة', <span dir="ltr" className="num">{card.reference}</span>, 1],
    ['المبلغ', <span className="num">{jod(card.amount)} د.أ</span>, 1],
    ['النبذة', card.bio, 2],
  ]
  return (
    <div className="mx-auto max-w-[680px]">
      <StepHead title={editing ? 'جاهزة للحفظ؟' : 'جاهزة للنشر؟'} text="راجع الملخص للمرة الأخيرة." />
      <div className="flex gap-5 rounded-[24px] border border-line bg-white p-4 sm:p-5">
        <BillImage bill={card} className="hidden aspect-[4/5] w-32 shrink-0 rounded-2xl sm:block" />
        <dl className="flex-1 divide-y divide-line">
          {rows.map(([k, v, s]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-[15px]">
              <dt className="text-muted">{k}</dt>
              <dd className="flex items-center gap-2 text-end font-medium">
                {v}
                <button onClick={() => onEdit(s)} aria-label={`تعديل ${k}`} className="text-muted hover:text-blue">
                  <PenLine className="size-3.5" strokeWidth={1.75} />
                </button>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className="mt-6 space-y-3">
        {[
          { i: Globe, t: 'معلومات الفاتورة علنية', d: 'الصورة والتصنيف والمبلغ والرقم والنبذة والقصة ستكون مرئية لكل الزوار.' },
          { i: ShieldCheck, t: 'أبشر لا يتعامل مع الأموال', d: 'لن تصلك أي مبالغ عبر أبشر. من يرغب بالمساعدة يسدّد الفاتورة مباشرة لدى الجهة المصدرة.' },
          { i: Clock, t: editing ? 'التعديلات تظهر مباشرة' : 'مراجعة قبل الظهور', d: editing ? 'سنحدّث بطاقتك فور الحفظ، وتُغلق تنبيهات الدفع الجزئي المفتوحة.' : 'يراجع فريق أبشر الفاتورة قبل ظهورها في الاكتشاف، وسنرسل لك إشعاراً.' },
        ].map(({ i: I, t, d: text }) => (
          <li key={t} className="flex gap-4 rounded-2xl bg-white/60 p-4">
            <I className="mt-0.5 size-5 shrink-0 text-blue" strokeWidth={1.6} />
            <div>
              <p className="font-medium">{t}</p>
              <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <label className={cx('mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border bg-white p-4', d.agreed ? 'border-blue/40' : error ? 'border-[#e3c4bb]' : 'border-line')}>
        <Checkbox checked={d.agreed} onChange={(v) => set('agreed', v)} />
        <span className="text-[15px] leading-7">
          أوافق على <a href="#/how" target="_blank" className="text-blue underline underline-offset-4">شروط النشر والخصوصية</a>، وأؤكد أن الفاتورة حقيقية وتخصني أو تخص أسرتي.
          {error && <span className="mt-1 block text-[13px] text-[#9a4a3a]">{error}</span>}
        </span>
      </label>
    </div>
  )
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <span className="relative mt-1 grid size-[22px] shrink-0 place-items-center">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer absolute inset-0 cursor-pointer opacity-0" />
      <span className={cx('size-full rounded-[7px] border-[1.5px] transition peer-focus-visible:ring-4 peer-focus-visible:ring-blue/20', checked ? 'border-blue bg-blue' : 'border-[#c9c7c1] bg-white')} />
      {checked && <Check className="pointer-events-none absolute size-3.5 text-white" strokeWidth={3} />}
    </span>
  )
}

function Success({ bill, edited, onAnother }: { bill: Bill; edited: boolean; onAnother: () => void }) {
  const steps = edited
    ? [{ t: 'حُفظت التعديلات', done: true }, { t: 'البطاقة محدّثة للزوار', done: bill.status === 'active' }]
    : [{ t: 'استلمنا فاتورتك', done: true }, { t: 'قيد المراجعة', current: true }, { t: 'تظهر في الاكتشاف' }]
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-[72px] max-w-[1280px] items-center px-4 lg:px-8">
        <Logo className="h-9" />
      </header>
      <div className="mx-auto grid max-w-[1100px] items-center gap-12 px-4 pb-16 pt-6 lg:grid-cols-[1fr_380px] lg:gap-20 lg:px-8 lg:pt-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
            className="grid size-16 place-items-center rounded-full bg-blue text-white"
          >
            <Check className="size-8" strokeWidth={2} />
          </motion.span>
          <h1 className="mt-8 text-[34px] font-bold leading-[1.3] lg:text-[44px]">{edited ? 'تم تحديث فاتورتك' : 'وصلت فاتورتك، أبشر.'}</h1>
          <p className="mt-4 max-w-lg text-[17px] leading-8 text-muted">
            {edited
              ? 'ستظهر المعلومات المحدّثة للزوار مباشرة.'
              : 'فاتورتك الآن قيد المراجعة من فريق أبشر، وستظهر في الاكتشاف بعد الموافقة. المراجعة تتأكد من وضوح المعلومات، ولا تعني التحقق من الفاتورة لدى الجهة المصدرة.'}
          </p>
          <ol className="mt-8 space-y-0">
            {steps.map((s, i) => (
              <li key={s.t} className="flex items-center gap-3 py-2">
                <span
                  className={cx(
                    'grid size-7 place-items-center rounded-full border text-xs',
                    s.done ? 'border-blue bg-blue text-white' : 'current' in s && s.current ? 'border-brown text-brown' : 'border-line text-muted',
                  )}
                >
                  {s.done ? <Check className="size-3.5" strokeWidth={2.5} /> : 'current' in s && s.current ? <Clock className="size-3.5" strokeWidth={2} /> : <span className="num">{i + 1}</span>}
                </span>
                <span className={s.done || ('current' in s && s.current) ? 'font-medium' : 'text-muted'}>{s.t}</span>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => navigate('/me')}>
              <LayoutDashboard className="size-[18px]" strokeWidth={1.75} />
              فواتيري
            </Button>
            {!edited && (
              <Button size="lg" variant="secondary" onClick={onAnother}>
                <Plus className="size-[18px]" strokeWidth={1.75} />
                أضف فاتورة أخرى
              </Button>
            )}
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, rotate: 0, y: 20 }} animate={{ opacity: 1, rotate: -2, y: 0 }} transition={{ delay: 0.15, type: 'spring', stiffness: 160, damping: 20 }} className="h-[560px]">
          <BillCard bill={bill} compact />
        </motion.div>
      </div>
    </div>
  )
}
