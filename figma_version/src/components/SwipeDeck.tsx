import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X, HandHeart, Bookmark, RotateCcw, Layers, ArrowLeft, RefreshCw } from 'lucide-react'
import type { Bill } from '@/lib/types'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { BillCard } from './BillCard'
import { StoryPanel } from './StoryPanel'
import { ReportModal } from './ReportModal'
import { HelpSheet } from './HelpSheet'
import { Button, cx } from './ui'

type Item = { kind: 'bill'; id: string } | { kind: 'divider'; id: 'divider' }

export interface DeckState {
  current: Bill | null
  position: number
  total: number
  inLowGroup: boolean
}

const THRESHOLD = 120
const ease = [0.32, 0.72, 0, 1] as const

export function SwipeDeck({
  normal,
  low,
  compact = false,
  keyboard = true,
  onState,
  onClearFilters,
  className,
}: {
  normal: Bill[]
  low: Bill[]
  compact?: boolean
  keyboard?: boolean
  onState?: (s: DeckState) => void
  onClearFilters?: () => void
  className?: string
}) {
  const store = useStore()
  // Freeze the order at mount: reports filed mid-session shouldn't reshuffle the stack under the visitor.
  const [items] = useState<Item[]>(() => [
    ...normal.map((b) => ({ kind: 'bill' as const, id: b.id })),
    ...(low.length ? [{ kind: 'divider' as const, id: 'divider' as const }, ...low.map((b) => ({ kind: 'bill' as const, id: b.id }))] : []),
  ])
  const [idx, setIdx] = useState(0)
  const [history, setHistory] = useState<number[]>([])
  const [story, setStory] = useState<Bill | null>(null)
  const [report, setReport] = useState<string | null>(null)
  const [help, setHelp] = useState<Bill | null>(null)
  const busy = useRef(false)

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-500, 0, 500], [-16, 0, 16])
  const progress = useTransform(x, (v) => Math.min(Math.abs(v) / 180, 1))
  const helpOpacity = useTransform(x, [24, THRESHOLD], [0, 1])
  const skipOpacity = useTransform(x, [-THRESHOLD, -24], [1, 0])

  const billOf = (it?: Item) => (it?.kind === 'bill' ? store.bills.find((b) => b.id === it.id) ?? null : null)
  const top = items[idx]
  const current = billOf(top)
  const dividerIdx = items.findIndex((i) => i.kind === 'divider')
  const modalOpen = !!(story || report || help)

  useEffect(() => {
    onState?.({
      current,
      position: Math.min(idx + 1 - (dividerIdx > -1 && idx > dividerIdx ? 1 : 0), normal.length + low.length),
      total: normal.length + low.length,
      inLowGroup: dividerIdx > -1 && idx >= dividerIdx,
    })
  }, [idx, current?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const fly = useCallback(
    (dir: 1 | -1) => {
      if (busy.current || idx >= items.length) return
      busy.current = true
      const bill = billOf(items[idx])
      const w = typeof window !== 'undefined' ? window.innerWidth : 1200
      animate(y, y.get() + 30, { duration: 0.4, ease })
      animate(x, dir * (w * 0.9 + 200), { duration: 0.42, ease }).then(() => {
        setHistory((h) => [...h, idx])
        setIdx((i) => i + 1)
        x.jump(0)
        y.jump(0)
        busy.current = false
        if (dir === 1 && bill) setHelp(bill)
      })
    },
    [idx, items], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const undo = () => {
    if (busy.current || !history.length) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    x.jump(-260)
    setIdx(prev)
    animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 })
  }

  const bookmark = (b: Bill) => {
    const added = store.toggleBookmark(b.id)
    store.notify(added ? 'حُفظت الفاتورة في المحفوظات' : 'أُزيلت من المحفوظات')
  }

  useEffect(() => {
    if (!keyboard) return
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (modalOpen || t.closest('input,textarea,select,[role=dialog]')) return
      if (e.key === 'ArrowRight') (e.preventDefault(), fly(1))
      else if (e.key === 'ArrowLeft') (e.preventDefault(), fly(-1))
      else if (e.key === 'Enter' && current) setStory(current)
      else if ((e.key === 's' || e.key === 'س') && current) bookmark(current)
      else if (e.key === 'Backspace') undo()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const springBack = () => {
    animate(x, 0, { type: 'spring', stiffness: 520, damping: 32 })
    animate(y, 0, { type: 'spring', stiffness: 520, damping: 32 })
  }

  const visible = items.slice(idx, idx + 3)
  const done = idx >= items.length

  return (
    <div className={cx('flex size-full flex-col', className)}>
      <div className="relative flex-1">
        {items.length === 0 ? (
          <EmptyCard
            title="لا توجد فواتير مطابقة"
            text="جرّب تصنيفاً أو نطاق مبلغ مختلفاً."
            action={onClearFilters && <Button variant="secondary" onClick={onClearFilters}>إظهار كل الفواتير</Button>}
          />
        ) : done ? (
          <EmptyCard
            title="وصلت إلى آخر الفواتير"
            text="شكراً لوقتك. يمكنك العودة إلى الفواتير التي حفظتها، أو البدء من جديد."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Button onClick={() => (setIdx(0), setHistory([]))}>
                  <RefreshCw className="size-4" strokeWidth={1.75} />
                  ابدأ من جديد
                </Button>
                <Button variant="secondary" onClick={() => navigate('/saved')}>
                  المحفوظات ({store.bookmarks.length})
                </Button>
              </div>
            }
          />
        ) : (
          [...visible].reverse().map((it) => {
            const depth = items.indexOf(it) - idx
            const isTop = depth === 0
            const bill = billOf(it)
            const content =
              it.kind === 'divider' ? (
                <DividerCard count={low.length} onContinue={() => fly(-1)} />
              ) : bill ? (
                <BillCard
                  bill={bill}
                  compact={compact}
                  lowPriority={store.isLowPriority(bill.id)}
                  bookmarked={store.bookmarks.includes(bill.id)}
                  onBookmark={() => bookmark(bill)}
                  onReport={() => setReport(bill.id)}
                  onReadStory={() => setStory(bill)}
                  overlay={isTop && <Stamps help={helpOpacity} skip={skipOpacity} />}
                />
              ) : null
            return isTop ? (
              <motion.div
                key={it.id}
                className="absolute inset-0 z-10 cursor-grab touch-none select-none active:cursor-grabbing"
                style={{ x, y, rotate }}
                drag
                dragMomentum={false}
                dragElastic={1}
                onDragEnd={(_, info) => {
                  const dx = info.offset.x
                  const vx = info.velocity.x
                  if (dx > THRESHOLD || vx > 800) fly(1)
                  else if (dx < -THRESHOLD || vx < -800) fly(-1)
                  else springBack()
                }}
                initial={false}
              >
                {content}
              </motion.div>
            ) : (
              <BackCard key={it.id} depth={depth} progress={progress}>
                {content}
              </BackCard>
            )
          })
        )}
      </div>

      {/* Physical left/right order mirrors the gesture: skip on the left, help on the right. */}
      <div dir="ltr" className={cx('flex shrink-0 items-center justify-center', compact ? 'gap-3 pt-5' : 'gap-3 pt-5 lg:gap-5 lg:pt-7')}>
        <RoundButton label="تراجع" size="sm" onClick={undo} disabled={!history.length}>
          <RotateCcw className="size-[18px]" strokeWidth={1.75} />
        </RoundButton>
        <RoundButton label="تخطّي" size="lg" onClick={() => fly(-1)} disabled={done || modalOpen} hint="←">
          <X className="size-7" strokeWidth={1.75} />
        </RoundButton>
        <RoundButton
          label="حفظ"
          size="md"
          onClick={() => current && bookmark(current)}
          disabled={!current}
          active={!!current && store.bookmarks.includes(current.id)}
        >
          <Bookmark className="size-5" strokeWidth={1.75} fill={current && store.bookmarks.includes(current.id) ? 'currentColor' : 'none'} />
        </RoundButton>
        <RoundButton label="مهتم بالمساعدة" size="lg" primary onClick={() => fly(1)} disabled={done || !current || modalOpen} hint="→">
          <HandHeart className="size-7" strokeWidth={1.6} />
        </RoundButton>
      </div>

      <StoryPanel
        bill={story}
        open={!!story}
        onClose={() => setStory(null)}
        onHelp={() => {
          const b = story
          setStory(null)
          if (b && current?.id === b.id) setTimeout(() => fly(1), 180)
          else setHelp(b)
        }}
      />
      <ReportModal billId={report} onClose={() => setReport(null)} />
      <HelpSheet bill={help} onClose={() => setHelp(null)} />
    </div>
  )
}

function BackCard({ depth, progress, children }: { depth: number; progress: MotionValue<number>; children: React.ReactNode }) {
  const scale = useTransform(progress, (p) => 1 - 0.045 * (depth - p))
  const y = useTransform(progress, (p) => 18 * (depth - p))
  const opacity = useTransform(progress, (p) => (depth === 2 ? 0.55 + 0.45 * p : 1))
  return (
    <motion.div className="pointer-events-none absolute inset-0 origin-bottom" style={{ scale, y, opacity, zIndex: 10 - depth }} aria-hidden>
      {children}
    </motion.div>
  )
}

function Stamps({ help, skip }: { help: MotionValue<number>; skip: MotionValue<number> }) {
  return (
    <>
      <motion.div style={{ opacity: help }} className="pointer-events-none absolute inset-0 rounded-[24px] ring-[3px] ring-inset ring-blue/70" />
      <motion.div style={{ opacity: skip }} className="pointer-events-none absolute inset-0 rounded-[24px] ring-[3px] ring-inset ring-ink/25" />
      <motion.div
        style={{ opacity: help }}
        className="pointer-events-none absolute left-6 top-6 flex -rotate-6 items-center gap-2 rounded-2xl border-2 border-blue bg-white/95 px-4 py-2 text-lg font-bold text-blue shadow-card"
      >
        <HandHeart className="size-5" strokeWidth={2} />
        مهتم بالمساعدة
      </motion.div>
      <motion.div
        style={{ opacity: skip }}
        className="pointer-events-none absolute right-6 top-6 flex rotate-6 items-center gap-2 rounded-2xl border-2 border-ink/50 bg-white/95 px-4 py-2 text-lg font-bold text-ink/70 shadow-card"
      >
        <X className="size-5" strokeWidth={2} />
        تخطّي
      </motion.div>
    </>
  )
}

function RoundButton({
  children,
  label,
  size,
  primary,
  active,
  hint,
  ...rest
}: {
  children: React.ReactNode
  label: string
  size: 'sm' | 'md' | 'lg'
  primary?: boolean
  active?: boolean
  hint?: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <motion.button
        {...rest}
        whileTap={{ scale: 0.9 }}
        whileHover={{ y: -2 }}
        aria-label={label}
        title={label}
        className={cx(
          'grid place-items-center rounded-full border transition-colors disabled:opacity-35 disabled:pointer-events-none',
          size === 'sm' && 'size-11',
          size === 'md' && 'size-[52px]',
          size === 'lg' && 'size-16',
          primary
            ? 'border-blue bg-blue text-white shadow-[0_10px_24px_-10px_rgb(50_93_121/0.7)] hover:bg-blue-deep'
            : active
              ? 'border-brown/30 bg-white text-brown shadow-card'
              : 'border-line bg-white text-ink shadow-card hover:border-[#d6d3cc]',
        )}
      >
        {children}
      </motion.button>
      {size !== 'sm' && (
        <span dir="rtl" className="hidden text-xs text-muted lg:block">
          {label}
          {hint && <span className="num ms-1.5 rounded border border-line bg-white px-1 text-[10px]">{hint}</span>}
        </span>
      )}
    </div>
  )
}

function DividerCard({ count, onContinue }: { count: number; onContinue: () => void }) {
  return (
    <div className="flex size-full flex-col items-center justify-center rounded-[24px] border border-line bg-white p-8 text-center shadow-card">
      <span className="grid size-14 place-items-center rounded-2xl bg-sand/70 text-[#86603f]">
        <Layers className="size-6" strokeWidth={1.6} />
      </span>
      <h3 className="mt-6 text-2xl font-semibold">شاهدت كل الفواتير ذات الأولوية</h3>
      <p className="mt-3 max-w-md text-[15px] leading-7 text-muted">
        الفواتير المتبقية ({count}) وصلتنا بلاغات بأنها سُدّدت أو أن معلوماتها غير صحيحة. لم يتم التحقق من هذه البلاغات بعد، لذا قد تحتاج إلى تأكد قبل الدفع.
      </p>
      <Button variant="secondary" className="mt-7" onPointerDown={(e) => e.stopPropagation()} onClick={onContinue}>
        متابعة
        <ArrowLeft className="size-4" strokeWidth={1.75} />
      </Button>
    </div>
  )
}

function EmptyCard({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[#dcd8d0] bg-white/60 p-8 text-center"
    >
      <h3 className="text-2xl font-semibold">{title}</h3>
      <p className="mt-3 max-w-sm text-[15px] leading-7 text-muted">{text}</p>
      {action && <div className="mt-7">{action}</div>}
    </motion.div>
  )
}
