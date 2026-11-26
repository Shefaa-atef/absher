import { useState } from 'react'
import { Lock, Check, X, RotateCcw, Ban, ClipboardCheck, Flag, Users, ListChecks, BarChart3, LogOut, CircleCheckBig, PieChart, ShieldAlert } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { ADMIN, CATEGORIES, catOf } from '@/lib/data'
import { jod, timeAgo } from '@/lib/format'
import type { Bill, ReportType } from '@/lib/types'
import { BillImage } from '@/components/BillImage'
import { Badge, Button, Field, Logo, inputCls, cx } from '@/components/ui'

const TABS = [
  { id: 'review', label: 'مراجعة الفواتير', icon: ClipboardCheck },
  { id: 'reports', label: 'البلاغات', icon: Flag },
  { id: 'bills', label: 'حالة الفواتير', icon: ListChecks },
  { id: 'applicants', label: 'أصحاب الفواتير', icon: Users },
  { id: 'analytics', label: 'إحصائيات', icon: BarChart3 },
]

const REPORT_META: Record<ReportType, { label: string; icon: typeof Flag }> = {
  paid: { label: 'دفعت الفاتورة', icon: CircleCheckBig },
  partial: { label: 'دفع جزئي', icon: PieChart },
  false: { label: 'معلومات غير صحيحة', icon: ShieldAlert },
}

export function Admin({ tab }: { tab: string }) {
  const store = useStore()
  if (!store.admin) return <AdminLogin />
  const pending = store.bills.filter((b) => b.status === 'pending').length
  const openReports = store.reports.filter((r) => !r.resolved && r.type !== 'partial').length

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-dvh lg:w-[260px] lg:shrink-0 lg:border-b-0 lg:border-l">
        <div className="flex items-center justify-between p-4 lg:block lg:p-6">
          <div className="flex items-center gap-3">
            <Logo className="h-8" />
            <Badge>الإدارة</Badge>
          </div>
          <button onClick={() => store.adminLogin(false)} className="text-muted lg:hidden" aria-label="خروج">
            <LogOut className="size-5" strokeWidth={1.75} />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 no-scrollbar lg:flex-col lg:px-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => navigate(`/admin/${t.id}`)}
              className={cx('flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition', tab === t.id ? 'bg-cream font-medium' : 'text-muted hover:bg-cream/60 hover:text-ink')}
            >
              <t.icon className="size-[18px]" strokeWidth={1.75} />
              <span className="flex-1 text-start">{t.label}</span>
              {t.id === 'review' && pending > 0 && <span className="num rounded-full bg-ink px-2 text-xs text-white">{pending}</span>}
              {t.id === 'reports' && openReports > 0 && <span className="num rounded-full bg-brown px-2 text-xs text-white">{openReports}</span>}
            </button>
          ))}
        </nav>
        <div className="hidden p-6 lg:block lg:absolute lg:bottom-0 lg:inset-x-0">
          <button onClick={() => navigate('/')} className="block text-sm text-muted hover:text-ink">العودة للموقع</button>
          <button onClick={() => store.adminLogin(false)} className="mt-3 flex items-center gap-2 text-sm text-muted hover:text-ink">
            <LogOut className="size-4" strokeWidth={1.75} />
            تسجيل الخروج
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 lg:p-10">
        <h1 className="mb-8 text-[28px] font-bold">{TABS.find((t) => t.id === tab)?.label}</h1>
        {tab === 'reports' ? <Reports /> : tab === 'bills' ? <BillsTable /> : tab === 'applicants' ? <Applicants /> : tab === 'analytics' ? <Analytics /> : <Review />}
      </main>
    </div>
  )
}

function AdminLogin() {
  const { adminLogin } = useStore()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <form
        className="w-full max-w-sm rounded-[24px] border border-line bg-white p-7 shadow-card"
        onSubmit={(e) => {
          e.preventDefault()
          if (email.trim() === ADMIN.email && pw === ADMIN.password) adminLogin(true)
          else setErr('بيانات الدخول غير صحيحة.')
        }}
      >
        <Logo className="h-9" />
        <h1 className="mt-6 flex items-center gap-2 text-xl font-semibold">
          <Lock className="size-5 text-muted" strokeWidth={1.75} />
          دخول الإدارة
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">حسابات الإدارة تُنشأ داخلياً فقط، ولا يوجد تسجيل عام.</p>
        <div className="mt-6 space-y-4">
          <Field label="البريد الإلكتروني">
            <input dir="ltr" className={cx(inputCls, 'text-right')} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="كلمة المرور" error={err}>
            <input type="password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" className="mt-6 w-full">دخول</Button>
        <p className="mt-4 text-center text-xs text-muted" dir="ltr">demo: {ADMIN.email} / {ADMIN.password}</p>
      </form>
    </div>
  )
}

function BillRow({ b, children }: { b: Bill; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      <BillImage bill={b} className="h-28 w-full shrink-0 rounded-xl sm:h-24 sm:w-20" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted">{catOf(b.category).label} · {b.company} · {timeAgo(b.createdAt)}</p>
        <h3 className="mt-1 font-semibold">{b.bio}</h3>
        <p className="mt-0.5 text-sm text-muted">
          <span className="num font-medium text-ink">{jod(b.amount)} د.أ</span> · <span dir="ltr" className="num">{b.reference}</span>
        </p>
      </div>
      {children}
    </div>
  )
}

function Review() {
  const { bills, setBillStatus, notify } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const pending = bills.filter((b) => b.status === 'pending')
  if (!pending.length) return <Empty text="لا توجد فواتير بانتظار المراجعة." />
  return (
    <ul className="space-y-3">
      {pending.map((b) => (
        <li key={b.id} className="overflow-hidden rounded-[20px] border border-line bg-white">
          <BillRow b={b}>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setOpen(open === b.id ? null : b.id)}>القصة</Button>
              <Button size="sm" variant="secondary" onClick={() => (setBillStatus(b.id, 'rejected'), notify('أُعيدت الفاتورة لصاحبها'))}>
                <X className="size-4" strokeWidth={1.75} />
                رفض
              </Button>
              <Button size="sm" onClick={() => (setBillStatus(b.id, 'active'), notify('نُشرت الفاتورة'))}>
                <Check className="size-4" strokeWidth={2} />
                نشر
              </Button>
            </div>
          </BillRow>
          {open === b.id && <p className="border-t border-line bg-cream/50 px-5 py-4 text-[15px] leading-8 text-[#3b3e3b]">{b.story}</p>}
        </li>
      ))}
    </ul>
  )
}

function Reports() {
  const { reports, bills, resolveReport, setBillStatus, notify } = useStore()
  const [show, setShow] = useState<'open' | 'all'>('open')
  const list = reports.filter((r) => (show === 'open' ? !r.resolved : true))
  return (
    <div>
      <div className="mb-5 flex gap-2">
        {(['open', 'all'] as const).map((s) => (
          <button key={s} onClick={() => setShow(s)} className={cx('rounded-full border px-4 py-1.5 text-sm', show === s ? 'border-ink bg-ink text-white' : 'border-line bg-white')}>
            {s === 'open' ? 'مفتوحة' : 'كل السجل'}
          </button>
        ))}
      </div>
      {!list.length ? (
        <Empty text="لا توجد بلاغات مفتوحة." />
      ) : (
        <ul className="space-y-3">
          {list.map((r) => {
            const b = bills.find((x) => x.id === r.billId)
            if (!b) return null
            const M = REPORT_META[r.type]
            return (
              <li key={r.id} className="overflow-hidden rounded-[20px] border border-line bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream/50 px-5 py-3">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <M.icon className="size-4" strokeWidth={1.75} />
                    {M.label}
                    <span className="font-normal text-muted">· {timeAgo(r.createdAt)}</span>
                  </span>
                  {r.resolved ? (
                    <Badge tone={r.resolution === 'restored' ? 'green' : 'neutral'}>
                      {r.resolution === 'restored' ? 'استُعيدت' : r.resolution === 'upheld' ? 'تم التأكيد' : 'مغلق'}
                    </Badge>
                  ) : (
                    <Badge tone={r.type === 'partial' ? 'blue' : 'brown'}>{r.type === 'partial' ? 'بانتظار تحديث صاحبها' : 'أولوية منخفضة'}</Badge>
                  )}
                </div>
                {r.note && <p className="px-5 pt-4 text-sm text-[#3b3e3b]">«{r.note}»</p>}
                <BillRow b={b}>
                  {!r.resolved && (
                    <div className="flex flex-wrap gap-2">
                      {r.type !== 'partial' && (
                        <Button size="sm" variant="secondary" onClick={() => (resolveReport(r.id, 'restored'), notify('استُعيدت الأولوية العادية'))}>
                          <RotateCcw className="size-4" strokeWidth={1.75} />
                          استعادة
                        </Button>
                      )}
                      {r.type === 'false' && (
                        <Button size="sm" variant="danger" onClick={() => (resolveReport(r.id, 'upheld'), setBillStatus(b.id, 'rejected'), notify('أُخفيت الفاتورة'))}>
                          <Ban className="size-4" strokeWidth={1.75} />
                          إخفاء الفاتورة
                        </Button>
                      )}
                      {r.type === 'paid' && (
                        <Button size="sm" onClick={() => (resolveReport(r.id, 'upheld'), notify('تم تأكيد البلاغ'))}>
                          <Check className="size-4" strokeWidth={2} />
                          تأكيد
                        </Button>
                      )}
                      {r.type === 'partial' && (
                        <Button size="sm" variant="ghost" onClick={() => resolveReport(r.id, 'dismissed')}>إغلاق</Button>
                      )}
                    </div>
                  )}
                </BillRow>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function BillsTable() {
  const { bills, setBillStatus, isLowPriority, reports } = useStore()
  return (
    <div className="overflow-x-auto rounded-[20px] border border-line bg-white">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b border-line text-start text-xs text-muted">
          <tr>
            {['النبذة', 'التصنيف', 'المبلغ', 'البلاغات', 'الأولوية', 'الحالة'].map((h) => (
              <th key={h} className="px-5 py-3 text-start font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {bills.map((b) => (
            <tr key={b.id}>
              <td className="px-5 py-3.5 font-medium">{b.bio}</td>
              <td className="px-5 py-3.5 text-muted">{catOf(b.category).short}</td>
              <td className="num px-5 py-3.5">{jod(b.amount)}</td>
              <td className="num px-5 py-3.5 text-muted">{reports.filter((r) => r.billId === b.id).length}</td>
              <td className="px-5 py-3.5">{isLowPriority(b.id) ? <Badge tone="brown">منخفضة</Badge> : <Badge>عادية</Badge>}</td>
              <td className="px-5 py-3.5">
                <select
                  value={b.status}
                  onChange={(e) => setBillStatus(b.id, e.target.value as Bill['status'])}
                  className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-blue"
                >
                  <option value="pending">قيد المراجعة</option>
                  <option value="active">منشورة</option>
                  <option value="rejected">مخفية</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Applicants() {
  const { applicants, bills } = useStore()
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {applicants.map((a) => (
        <li key={a.id} className="flex items-center gap-4 rounded-[20px] border border-line bg-white p-5">
          <span className="grid size-11 place-items-center rounded-full bg-sand font-semibold text-[#6b4d34]">{a.name.slice(0, 1)}</span>
          <div>
            <p className="font-semibold">{a.name}</p>
            <p className="num text-sm text-muted" dir="ltr">{a.phone.replace(/(\d{3})\d{4}(\d{3})/, '$1 •••• $2')}</p>
            <p className="mt-0.5 text-xs text-muted">{bills.filter((b) => b.ownerId === a.id).length} فاتورة · انضم {timeAgo(a.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Analytics() {
  const { bills, reports, applicants, isLowPriority } = useStore()
  const active = bills.filter((b) => b.status === 'active')
  const stats = [
    ['فواتير منشورة', active.length],
    ['قيد المراجعة', bills.filter((b) => b.status === 'pending').length],
    ['أولوية منخفضة', active.filter((b) => isLowPriority(b.id)).length],
    ['بلاغات مفتوحة', reports.filter((r) => !r.resolved).length],
    ['أصحاب الفواتير', applicants.length],
    ['مجموع المبالغ المنشورة', `${jod(active.reduce((s, b) => s + b.amount, 0))} د.أ`],
  ]
  const max = Math.max(1, ...CATEGORIES.map((c) => active.filter((b) => b.category === c.id).length))
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-[20px] border border-line bg-white p-5">
            <p className="text-sm text-muted">{k}</p>
            <p className="num mt-2 text-[28px] font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[20px] border border-line bg-white p-6">
        <h3 className="font-semibold">الفواتير حسب التصنيف</h3>
        <ul className="mt-5 space-y-3">
          {CATEGORIES.map((c) => {
            const n = active.filter((b) => b.category === c.id).length
            return (
              <li key={c.id} className="grid grid-cols-[90px_1fr_32px] items-center gap-3 text-sm">
                <span className="text-muted">{c.short}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[#f1efea]">
                  <span className="block h-full rounded-full bg-blue" style={{ width: `${(n / max) * 100}%` }} />
                </span>
                <span className="num text-end">{n}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-[20px] border border-dashed border-[#dcd8d0] py-16 text-center text-muted">{text}</p>
}
