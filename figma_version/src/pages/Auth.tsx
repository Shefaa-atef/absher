import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { BillCard } from '@/components/BillCard'
import { Button, Field, inputCls, cx } from '@/components/ui'

export const PHONE_RE = /^07[789]\d{7}$/

export function Auth({ next }: { next: string }) {
  const { login, register, user, bills } = useStore()
  const [mode, setMode] = useState<'login' | 'register'>('register')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  if (user) {
    setTimeout(() => navigate(next), 0)
    return null
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const err: Record<string, string> = {}
    const p = phone.replace(/\s/g, '')
    if (mode === 'register' && name.trim().length < 2) err.name = 'اكتب اسماً يظهر لك فقط في حسابك.'
    if (!PHONE_RE.test(p)) err.phone = 'أدخل رقم هاتف أردني صحيح يبدأ بـ 07'
    if (password.length < 6) err.password = 'كلمة المرور 6 أحرف على الأقل'
    setErrors(err)
    if (Object.keys(err).length) return
    setPending(true)
    setTimeout(() => {
      const r = mode === 'login' ? login(p, password) : register(name.trim(), p, password)
      setPending(false)
      if (typeof r === 'string') setErrors({ form: r })
      else navigate(next)
    }, 500)
  }

  const sample = bills.find((b) => b.id === 'b2') ?? bills[0]

  return (
    <div className="mx-auto grid max-w-[1200px] items-center gap-16 px-4 py-12 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-[1fr_1fr] lg:px-8">
      <div className="mx-auto w-full max-w-[440px]">
        <h1 className="text-[32px] font-bold leading-[1.3] lg:text-[38px]">{mode === 'register' ? 'أنشئ حسابك لنشر فاتورتك' : 'أهلاً بعودتك'}</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          الحساب لأصحاب الفواتير فقط. من يرغب بالمساعدة لا يحتاج إلى تسجيل.
        </p>

        <div className="mt-8 grid grid-cols-2 rounded-2xl bg-[#efede8] p-1">
          {(['register', 'login'] as const).map((m) => (
            <button
              key={m}
              onClick={() => (setMode(m), setErrors({}))}
              className={cx('h-11 rounded-xl text-[15px] transition', mode === m ? 'bg-white font-medium shadow-card' : 'text-muted')}
            >
              {m === 'register' ? 'حساب جديد' : 'تسجيل الدخول'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-7 space-y-5" noValidate>
          {mode === 'register' && (
            <Field label="الاسم" hint="لن يظهر اسمك على الفاتورة المنشورة." error={errors.name}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: أبو محمد" autoComplete="name" />
            </Field>
          )}
          <Field label="رقم الهاتف" error={errors.phone}>
            <input
              className={cx(inputCls, 'num text-right')}
              dir="ltr"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07X XXX XXXX"
              autoComplete="tel"
            />
          </Field>
          <Field label="كلمة المرور" error={errors.password}>
            <div className="relative">
              <input
                className={cx(inputCls, 'pe-12')}
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'إخفاء' : 'إظهار'} className="absolute left-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center text-muted">
                {show ? <EyeOff className="size-[18px]" strokeWidth={1.75} /> : <Eye className="size-[18px]" strokeWidth={1.75} />}
              </button>
            </div>
          </Field>
          {errors.form && <p className="rounded-xl bg-[#f6e9e5] px-4 py-3 text-sm text-[#8c3b2f]">{errors.form}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? 'لحظة…' : mode === 'register' ? 'إنشاء الحساب والمتابعة' : 'دخول'}
          </Button>
          {mode === 'login' && (
            <p className="text-center text-[13px] text-muted">
              للتجربة: <span className="num" dir="ltr">0791234567</span> / <span className="num">123456</span>
            </p>
          )}
        </form>
        <p className="mt-8 flex items-start gap-2 text-[13px] leading-6 text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue" strokeWidth={1.75} />
          نستخدم رقم هاتفك لإرسال تنبيهات حول فاتورتك فقط، ولا يظهر لأي زائر.
        </p>
      </div>

      <div className="relative hidden h-[600px] lg:block">
        <div className="absolute inset-0 rounded-[32px] bg-sand/50" />
        <div className="absolute inset-x-16 inset-y-12 rotate-[2deg]">
          {sample && <BillCard bill={sample} compact />}
        </div>
      </div>
    </div>
  )
}
