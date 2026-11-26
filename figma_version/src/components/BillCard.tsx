import { Bookmark, BookOpen, Copy, Flag, Check, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Bill } from '@/lib/types'
import { catOf } from '@/lib/data'
import { copyText, jod } from '@/lib/format'
import { useStore } from '@/lib/store'
import { BillImage } from './BillImage'
import { cx } from './ui'

export type CardBill = Pick<Bill, 'category' | 'company' | 'reference' | 'amount' | 'bio' | 'image' | 'imageKind' | 'doc' | 'dueDate'> & { id?: string }

export function CopyReference({ reference, size = 'md', className }: { reference: string; size?: 'md' | 'lg'; className?: string }) {
  const { notify } = useStore()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={async (e) => {
        e.stopPropagation()
        if (!reference) return
        if (await copyText(reference)) {
          setDone(true)
          notify('تم نسخ رقم الفاتورة')
          setTimeout(() => setDone(false), 1800)
        }
      }}
      className={cx(
        'group flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-cream text-start transition hover:border-blue/30 hover:bg-blue/[0.03]',
        size === 'lg' ? 'px-5 py-4' : 'px-4 py-3',
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-xs text-muted">رقم الفاتورة</span>
        <span dir="ltr" className={cx('num mt-0.5 block truncate text-right font-semibold text-ink', size === 'lg' ? 'text-2xl' : 'text-[17px]')}>
          {reference || '— — —'}
        </span>
      </span>
      <span
        className={cx(
          'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium transition',
          done ? 'bg-blue text-white' : 'bg-white text-blue border border-line group-hover:border-blue/30',
        )}
      >
        {done ? <Check className="size-4" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
        {done ? 'تم النسخ' : 'نسخ'}
      </span>
    </button>
  )
}

export function BillCard({
  bill,
  compact = false,
  onReadStory,
  onReport,
  onBookmark,
  bookmarked,
  lowPriority,
  overlay,
  className,
}: {
  bill: CardBill
  /** Forces the vertical (mobile) composition at every breakpoint. */
  compact?: boolean
  onReadStory?: () => void
  onReport?: () => void
  onBookmark?: () => void
  bookmarked?: boolean
  lowPriority?: boolean
  overlay?: ReactNode
  className?: string
}) {
  const cat = catOf(bill.category)
  const Icon = cat.icon
  const L = (base: string, lg: string) => (compact ? base : `${base} ${lg}`)
  const stop = (e: React.PointerEvent) => e.stopPropagation()

  return (
    <article
      className={cx(
        'relative flex size-full overflow-hidden rounded-[24px] border border-line bg-white shadow-card',
        L('flex-col', 'lg:flex-row'),
        className,
      )}
    >
      <div className={cx('relative shrink-0', L('h-[46%] w-full', 'lg:h-full lg:w-[47%]'))}>
        <BillImage bill={bill} className="size-full" />
        {lowPriority && (
          <div className="absolute inset-x-3 top-3 flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 text-xs text-[#8a5a2b] backdrop-blur">
            <TriangleAlert className="size-4 shrink-0" strokeWidth={1.75} />
            وصلنا بلاغ حول هذه الفاتورة، قد تحتاج إلى تحقق
          </div>
        )}
      </div>

      <div className={cx('flex min-h-0 flex-1 flex-col', L('p-5 gap-4', 'lg:p-10 lg:gap-6'))}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue/[0.07] px-3 py-1.5 text-[13px] font-medium text-blue">
            <Icon className="size-4" strokeWidth={1.75} />
            {cat.label}
          </span>
          <div className="flex items-center gap-1">
            {onBookmark && (
              <button
                onPointerDown={stop}
                onClick={(e) => (e.stopPropagation(), onBookmark())}
                aria-label={bookmarked ? 'إزالة من المحفوظات' : 'حفظ لوقت لاحق'}
                aria-pressed={bookmarked}
                className={cx('grid size-9 place-items-center rounded-full transition hover:bg-ink/5', bookmarked ? 'text-brown' : 'text-muted')}
              >
                <Bookmark className="size-[18px]" strokeWidth={1.75} fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
            {onReport && (
              <button
                onPointerDown={stop}
                onClick={(e) => (e.stopPropagation(), onReport())}
                aria-label="إبلاغ عن الفاتورة"
                className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-ink/5 hover:text-ink"
              >
                <Flag className="size-[17px]" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        <h2 className={cx('font-semibold leading-[1.35] text-ink text-balance', L('text-[22px]', 'lg:mt-auto lg:text-[34px]'))}>
          {bill.bio || <span className="text-[#b5b6b0]">نبذتك القصيرة</span>}
        </h2>

        <div>
          <span className="block text-xs text-muted">المبلغ المطلوب</span>
          <span className="mt-1 flex items-baseline gap-2">
            <span className={cx('num font-semibold text-ink', L('text-[34px] leading-none', 'lg:text-[52px]'))}>{jod(bill.amount || 0)}</span>
            <span className={cx('font-medium text-muted', L('text-base', 'lg:text-xl'))}>د.أ</span>
          </span>
        </div>

        <div className={cx('flex flex-col gap-2.5', L('mt-auto', 'lg:mt-0'))}>
          <CopyReference reference={bill.reference} />
          <button
            type="button"
            onPointerDown={stop}
            onClick={(e) => (e.stopPropagation(), onReadStory?.())}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-medium text-ink transition hover:bg-ink/[0.04]"
          >
            <BookOpen className="size-[18px] text-brown" strokeWidth={1.75} />
            اقرأ القصة
          </button>
        </div>
      </div>
      {overlay}
    </article>
  )
}
