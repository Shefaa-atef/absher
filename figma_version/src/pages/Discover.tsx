import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { LayoutGrid, Bookmark, ArrowLeft, Keyboard, ShieldCheck } from 'lucide-react'
import { useStore } from '@/lib/store'
import { CATEGORIES } from '@/lib/data'
import { navigate } from '@/lib/router'
import type { Bill, BillCategory } from '@/lib/types'
import { SwipeDeck, type DeckState } from '@/components/SwipeDeck'
import { cx } from '@/components/ui'

const AMOUNTS = [
  { id: 'all', label: 'كل المبالغ', test: () => true },
  { id: 'lt50', label: 'أقل من 50 د.أ', test: (b: Bill) => b.amount < 50 },
  { id: '50-150', label: '50 – 150 د.أ', test: (b: Bill) => b.amount >= 50 && b.amount <= 150 },
  { id: 'gt150', label: 'أكثر من 150 د.أ', test: (b: Bill) => b.amount > 150 },
] as const

export function Discover() {
  const { feed, bookmarks } = useStore()
  const [cat, setCat] = useState<BillCategory | 'all'>('all')
  const [amount, setAmount] = useState<(typeof AMOUNTS)[number]['id']>('all')
  const [loading, setLoading] = useState(true)
  const [state, setState] = useState<DeckState | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 650)
    return () => clearTimeout(t)
  }, [])

  const amountTest = AMOUNTS.find((a) => a.id === amount)!.test
  const { normal, low } = useMemo(
    () => feed((b) => (cat === 'all' || b.category === cat) && amountTest(b)),
    [cat, amount, loading], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const counts = useMemo(() => {
    const all = feed()
    const list = [...all.normal, ...all.low]
    return Object.fromEntries(CATEGORIES.map((c) => [c.id, list.filter((b) => b.category === c.id).length])) as Record<string, number>
  }, [feed])

  const clear = () => (setCat('all'), setAmount('all'))
  const key = `${cat}|${amount}`

  return (
    <div className="mx-auto flex h-[calc(100dvh-64px)] max-w-[1360px] flex-col lg:grid lg:h-[calc(100dvh-72px)] lg:grid-cols-[232px_1fr_232px] lg:gap-10 lg:px-8">
      {/* Filters — desktop rail */}
      <aside className="hidden flex-col gap-8 overflow-y-auto py-8 no-scrollbar lg:flex">
        <div>
          <h3 className="mb-3 px-3 text-xs font-medium text-muted">التصنيف</h3>
          <div className="flex flex-col gap-0.5">
            <RailItem on={cat === 'all'} onClick={() => setCat('all')} icon={LayoutGrid} label="كل الفواتير" />
            {CATEGORIES.filter((c) => counts[c.id] > 0).map((c) => (
              <RailItem key={c.id} on={cat === c.id} onClick={() => setCat(c.id)} icon={c.icon} label={c.short} count={counts[c.id]} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-3 px-3 text-xs font-medium text-muted">المبلغ</h3>
          <div className="flex flex-col gap-0.5">
            {AMOUNTS.map((a) => (
              <RailItem key={a.id} on={amount === a.id} onClick={() => setAmount(a.id)} label={a.label} />
            ))}
          </div>
        </div>
      </aside>

      {/* Filters — mobile chips */}
      <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-1 pt-3 no-scrollbar lg:hidden">
        <Chip on={cat === 'all'} onClick={() => setCat('all')}>الكل</Chip>
        {CATEGORIES.filter((c) => counts[c.id] > 0).map((c) => (
          <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>
            <c.icon className="size-3.5" strokeWidth={1.75} />
            {c.short}
          </Chip>
        ))}
        <span className="mx-1 w-px shrink-0 bg-line" />
        {AMOUNTS.slice(1).map((a) => (
          <Chip key={a.id} on={amount === a.id} onClick={() => setAmount(amount === a.id ? 'all' : a.id)}>{a.label}</Chip>
        ))}
      </div>

      {/* Deck */}
      <section className="flex min-h-0 flex-1 flex-col px-4 pb-5 pt-3 lg:px-0 lg:pb-8 lg:pt-8" aria-label="اكتشف الفواتير">
        <div className="mx-auto flex min-h-0 w-full max-w-[440px] flex-1 flex-col lg:max-w-[920px]">
          {loading ? <DeckSkeleton /> : <SwipeDeck key={key} normal={normal} low={low} onState={setState} onClearFilters={clear} />}
        </div>
      </section>

      {/* Context — desktop rail */}
      <aside className="hidden flex-col gap-5 py-8 lg:flex">
        <div className="rounded-[20px] border border-line bg-white p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-muted">{state?.inLowGroup ? 'فواتير وصلتها بلاغات' : 'فواتير اليوم'}</span>
            <span dir="ltr" className="num text-sm font-medium">
              {state?.total ? `${Math.min(state.position, state.total)} / ${state.total}` : '—'}
            </span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#f0eee9]">
            <motion.div
              className={cx('h-full rounded-full', state?.inLowGroup ? 'bg-brown' : 'bg-blue')}
              animate={{ width: state?.total ? `${(Math.min(state.position, state.total) / state.total) * 100}%` : '0%' }}
            />
          </div>
          <p className="mt-4 text-[13px] leading-6 text-muted">
            {state?.inLowGroup ? 'تظهر هذه الفواتير أخيراً لأنها قد تحتاج إلى تحقق.' : 'تظهر الفواتير الأحدث أولاً. الفواتير المُبلغ عنها تأتي في النهاية.'}
          </p>
        </div>

        <div className="rounded-[20px] border border-line bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <Keyboard className="size-4 text-muted" strokeWidth={1.75} />
            اختصارات
          </h3>
          <dl className="mt-4 space-y-2.5 text-[13px]">
            {[
              ['→', 'مهتم بالمساعدة'],
              ['←', 'تخطّي'],
              ['Enter', 'اقرأ القصة'],
              ['S', 'حفظ'],
              ['⌫', 'تراجع'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between">
                <dt className="text-muted">{v}</dt>
                <dd className="num min-w-7 rounded-md border border-line bg-cream px-1.5 py-0.5 text-center text-[11px] font-medium">{k}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-line pt-4 text-[13px] leading-6 text-muted">أو اسحب البطاقة بالفأرة يميناً أو يساراً.</p>
        </div>

        <button
          onClick={() => navigate('/saved')}
          className="group flex items-center justify-between rounded-[20px] border border-line bg-white p-5 text-start transition hover:border-[#d6d3cc]"
        >
          <span className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brown/10 text-brown">
              <Bookmark className="size-4" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-medium">المحفوظات</span>
              <span className="num text-xs text-muted">{bookmarks.length} فاتورة على هذا الجهاز</span>
            </span>
          </span>
          <ArrowLeft className="size-4 text-muted transition group-hover:-translate-x-0.5" strokeWidth={1.75} />
        </button>

        <p className="mt-auto flex items-start gap-2 px-1 text-xs leading-6 text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue" strokeWidth={1.75} />
          أبشر لا يعالج المدفوعات. تسدّد الفاتورة مباشرة عبر خدمة الدفع التي تستخدمها.
        </p>
      </aside>
    </div>
  )
}

function RailItem({ on, onClick, icon: Icon, label, count }: { on: boolean; onClick: () => void; icon?: typeof LayoutGrid; label: string; count?: number }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[15px] transition',
        on ? 'bg-white font-medium text-ink shadow-card' : 'text-muted hover:bg-white/60 hover:text-ink',
      )}
    >
      {Icon && <Icon className={cx('size-[18px]', on ? 'text-blue' : '')} strokeWidth={1.75} />}
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="num text-xs text-[#a3a59f]">{count}</span>}
    </button>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition',
        on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink',
      )}
    >
      {children}
    </button>
  )
}

function DeckSkeleton() {
  return (
    <div className="flex size-full flex-col" aria-busy="true" aria-label="جارٍ تحميل الفواتير">
      <div className="relative flex-1">
        <div className="absolute inset-0 translate-y-[18px] scale-[0.955] rounded-[24px] bg-white/60" />
        <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[24px] border border-line bg-white lg:flex-row">
          <div className="h-[46%] animate-pulse bg-[#efebe4] lg:h-full lg:w-[47%]" />
          <div className="flex flex-1 flex-col gap-4 p-5 lg:justify-end lg:p-10">
            <div className="h-7 w-28 animate-pulse rounded-full bg-[#f1efea]" />
            <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[#f1efea]" />
            <div className="h-12 w-1/2 animate-pulse rounded-lg bg-[#f1efea]" />
            <div className="h-16 animate-pulse rounded-2xl bg-[#f1efea]" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3 pt-5 lg:pt-7">
        {[44, 64, 52, 64].map((s, i) => (
          <div key={i} className="animate-pulse rounded-full bg-white" style={{ width: s, height: s }} />
        ))}
      </div>
    </div>
  )
}
