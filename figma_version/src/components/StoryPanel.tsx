import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { ArrowRight, X, HandHeart } from 'lucide-react'
import { catOf } from '@/lib/data'
import { jod } from '@/lib/format'
import { CopyReference, type CardBill } from './BillCard'
import { BillImage } from './BillImage'
import { Button } from './ui'

export function StoryPanel({
  bill,
  open,
  onClose,
  onHelp,
}: {
  bill: (CardBill & { story: string }) | null
  open: boolean
  onClose: () => void
  onHelp?: () => void
}) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && bill && (
        <motion.div className="fixed inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/20 lg:bg-ink/10" onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="القصة الكاملة"
            className="absolute inset-0 flex flex-col bg-white lg:inset-y-3 lg:left-3 lg:right-auto lg:w-[520px] lg:rounded-[24px] lg:border lg:border-line lg:shadow-lift"
            initial={{ x: '-6%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-6%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
          >
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4 lg:px-6">
              <button onClick={onClose} className="flex items-center gap-2 rounded-xl px-2 py-2 text-[15px] text-ink hover:bg-ink/5">
                <ArrowRight className="size-5" strokeWidth={1.75} />
                <span>العودة للبطاقة</span>
              </button>
              <button onClick={onClose} aria-label="إغلاق" className="hidden size-9 place-items-center rounded-full text-muted hover:bg-ink/5 lg:grid">
                <X className="size-[18px]" strokeWidth={1.75} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto">
              <div className="flex items-center gap-4 border-b border-line px-5 py-5 lg:px-8">
                <BillImage bill={bill} className="size-16 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <div className="text-[13px] text-muted">{catOf(bill.category).label}</div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="num text-2xl font-semibold">{jod(bill.amount || 0)}</span>
                    <span className="text-sm text-muted">د.أ</span>
                  </div>
                </div>
              </div>

              <article className="px-5 py-8 lg:px-8 lg:py-10">
                <span className="text-xs font-medium tracking-wide text-brown">الحكاية</span>
                <h2 className="mt-3 text-[28px] font-semibold leading-[1.4] text-balance lg:text-[32px]">{bill.bio}</h2>
                <div className="mt-6 h-px w-10 bg-brown/50" />
                <p className="mt-6 whitespace-pre-line text-[17px] leading-[2.05] text-[#3b3e3b] lg:text-[18px]">
                  {bill.story || <span className="text-[#b5b6b0]">ستظهر قصتك الكاملة هنا.</span>}
                </p>
              </article>
            </div>

            <footer className="shrink-0 space-y-3 border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:rounded-b-[24px] lg:p-6">
              <CopyReference reference={bill.reference} />
              {onHelp && (
                <Button className="w-full" size="lg" onClick={onHelp}>
                  <HandHeart className="size-5" strokeWidth={1.75} />
                  أريد المساعدة في هذه الفاتورة
                </Button>
              )}
            </footer>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
