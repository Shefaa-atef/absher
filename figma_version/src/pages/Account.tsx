import { useEffect, useState } from 'react'
import { Plus, PenLine, Bell, PieChart, CircleCheck, CircleX, ShieldAlert, ExternalLink, LogOut, FileText, Settings } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { catOf } from '@/lib/data'
import { jod, timeAgo } from '@/lib/format'
import type { Bill } from '@/lib/types'
import { BillImage } from '@/components/BillImage'
import { Badge, Button, Field, inputCls, cx } from '@/components/ui'
import { PHONE_RE } from './Auth'

const TABS = [
  { id: 'bills', label: 'فواتيري', icon: FileText },
  { id: 'notifications', label: 'الإشعارات', icon: Bell },
  { id: 'settings', label: 'الحساب', icon: Settings },
]

export function Account({ tab }: { tab: string }) {
  const store = useStore()
  const { user } = store
  useEffect(() => {
    if (!user) navigate('/auth?next=/me')
  }, [user])
  if (!user) return null

  const unread = store.notifications.filter((n) => n.userId === user.id && !n.read).length

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[15px] text-muted">أهلاً {user.name}</p>
          <h1 className="mt-1 text-[32px] font-bold lg:text-[40px]">لوحة فواتيرك</h1>
        </div>
        <Button onClick={() => navigate('/create')}>
          <Plus className="size-[18px]" strokeWidth={1.75} />
          أضف فاتورة
        </Button>
      </div>
      <nav className="mt-8 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => navigate(t.id === 'bills' ? '/me' : `/me/${t.id}`)}
            className={cx('-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-[15px] transition', tab === t.id ? 'border-ink font-medium' : 'border-transparent text-muted hover:text-ink')}
          >
            <t.icon className="size-4" strokeWidth={1.75} />
            {t.label}
            {t.id === 'notifications' && unread > 0 && <span className="num grid min-w-5 place-items-center rounded-full bg-brown px-1.5 text-[11px] text-white">{unread}</span>}
          </button>
        ))}
      </nav>
      <div className="pt-8">
        {tab === 'notifications' ? <Notifications /> : tab === 'settings' ? <SettingsTab /> : <MyBills />}
      </div>
    </div>
  )
}

function statusOf(b: Bill, low: boolean): { label: string; tone: 'neutral' | 'blue' | 'warn' | 'green' | 'brown' } {
  if (b.status === 'pending') return { label: 'قيد المراجعة', tone: 'warn' }
  if (b.status === 'rejected') return { label: 'غير منشورة', tone: 'neutral' }
  if (low) return { label: 'منشورة — أولوية منخفضة', tone: 'brown' }
  return { label: 'منشورة', tone: 'green' }
}

function MyBills() {
  const { bills, reports, user, isLowPriority } = useStore()
  const mine = bills.filter((b) => b.ownerId === user!.id)
  if (!mine.length)
    return (
      <div className="flex flex-col items-center rounded-[24px] border border-dashed border-[#dcd8d0] px-6 py-20 text-center">
        <h2 className="text-xl font-semibold">لم تنشر أي فاتورة بعد</h2>
        <p className="mt-2 text-muted">ابدأ بصورة واضحة لفاتورتك، والباقي سهل.</p>
        <Button className="mt-7" onClick={() => navigate('/create')}>أضف فاتورتك</Button>
      </div>
    )
  return (
    <ul className="space-y-3">
      {mine.map((b) => {
        const rs = reports.filter((r) => r.billId === b.id)
        const partial = rs.filter((r) => r.type === 'partial' && !r.resolved)
        const low = isLowPriority(b.id)
        const st = statusOf(b, low)
        return (
          <li key={b.id} className="overflow-hidden rounded-[22px] border border-line bg-white">
            {partial.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe3d4] bg-[#fbf5ee] px-5 py-3.5">
                <p className="flex items-start gap-2.5 text-sm leading-6 text-[#7a5230]">
                  <PieChart className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                  <span>
                    أبلغ {partial.length === 1 ? 'زائر' : `${partial.length} زوار`} أنه دفع جزءاً من الفاتورة
                    {partial[0].note && <span className="text-[#9a7350]"> — «{partial[0].note}»</span>}. تحقق من المبلغ المتبقي وحدّثه.
                  </span>
                </p>
                <Button size="sm" onClick={() => navigate(`/edit/${b.id}`)}>حدّث المبلغ</Button>
              </div>
            )}
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <BillImage bill={b} className="h-24 w-full shrink-0 rounded-xl sm:size-20" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <span className="text-xs text-muted">{catOf(b.category).label} · حُدّثت {timeAgo(b.updatedAt)}</span>
                </div>
                <h3 className="mt-2 truncate text-lg font-semibold">{b.bio}</h3>
                <p className="mt-0.5 text-sm text-muted">
                  <span className="num font-medium text-ink">{jod(b.amount)} د.أ</span> · رقم <span dir="ltr" className="num">{b.reference}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {rs.length > 0 && <span className="num text-xs text-muted">{rs.length} بلاغ</span>}
                {b.status === 'active' && (
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/bill/${b.id}`)}>
                    <ExternalLink className="size-4" strokeWidth={1.75} />
                    عرض
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => navigate(`/edit/${b.id}`)}>
                  <PenLine className="size-4" strokeWidth={1.75} />
                  تعديل
                </Button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function Notifications() {
  const { notifications, user, bills, markNotificationsRead } = useStore()
  const mine = notifications.filter((n) => n.userId === user!.id)
  const [snapshot] = useState(() => new Set(mine.filter((n) => !n.read).map((n) => n.id)))
  useEffect(() => {
    const t = setTimeout(markNotificationsRead, 800)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!mine.length) return <p className="py-16 text-center text-muted">لا توجد إشعارات حالياً.</p>

  const meta = {
    partial: { icon: PieChart, t: 'بلاغ دفع جزئي', d: 'أبلغ زائر أنه دفع جزءاً من فاتورتك. حدّث المبلغ المتبقي ليبقى دقيقاً.', cta: 'حدّث المبلغ' },
    false: { icon: ShieldAlert, t: 'بلاغ حول دقة المعلومات', d: 'أبلغ زائر أن معلومات فاتورتك قد تكون غير صحيحة. سيراجعها فريق أبشر، ويمكنك تعديلها الآن.', cta: 'راجع الفاتورة' },
    approved: { icon: CircleCheck, t: 'نُشرت فاتورتك', d: 'فاتورتك الآن ظاهرة في الاكتشاف.', cta: 'عرض' },
    rejected: { icon: CircleX, t: 'لم تُنشر فاتورتك', d: 'تحتاج الفاتورة إلى تعديل قبل النشر. تأكد من وضوح الصورة ومطابقة الرقم والمبلغ.', cta: 'تعديل' },
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-white">
      {mine.map((n) => {
        const m = meta[n.kind]
        const b = bills.find((x) => x.id === n.billId)
        return (
          <li key={n.id} className={cx('flex gap-4 p-5', snapshot.has(n.id) && 'bg-blue/[0.03]')}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream text-ink">
              <m.icon className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold">{m.t}</h3>
                <span className="shrink-0 text-xs text-muted">{timeAgo(n.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm leading-6 text-muted">{m.d}</p>
              {b && <p className="mt-1 text-xs text-[#9a9c96]">{b.bio} · <span className="num">{jod(b.amount)} د.أ</span></p>}
              {b && (
                <button
                  onClick={() => navigate(n.kind === 'approved' ? `/bill/${b.id}` : `/edit/${b.id}`)}
                  className="mt-3 text-sm font-medium text-blue hover:underline"
                >
                  {m.cta}
                </button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function SettingsTab() {
  const { user, updateAccount, logout, notify, resetDemo } = useStore()
  const [name, setName] = useState(user!.name)
  const [phone, setPhone] = useState(user!.phone)
  const [err, setErr] = useState('')
  return (
    <div className="max-w-lg space-y-6">
      <Field label="الاسم" hint="يظهر لك فقط، ولا يظهر على فواتيرك.">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="رقم الهاتف" error={err}>
        <input className={cx(inputCls, 'num text-right')} dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => {
            if (!PHONE_RE.test(phone)) return setErr('أدخل رقم هاتف أردني صحيح')
            setErr('')
            updateAccount({ name: name.trim() || user!.name, phone })
            notify('حُفظت التغييرات')
          }}
        >
          حفظ التغييرات
        </Button>
        <Button variant="secondary" onClick={() => (logout(), navigate('/'))}>
          <LogOut className="size-4" strokeWidth={1.75} />
          تسجيل الخروج
        </Button>
      </div>
      <div className="border-t border-line pt-6">
        <button onClick={() => (resetDemo(), navigate('/'))} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          إعادة ضبط بيانات النموذج التجريبي
        </button>
      </div>
    </div>
  )
}
