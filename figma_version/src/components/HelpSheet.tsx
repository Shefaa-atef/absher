import { Landmark, Search, Hash, ShieldCheck, ArrowUpLeft } from 'lucide-react'
import type { Bill } from '@/lib/types'
import { catOf } from '@/lib/data'
import { jod } from '@/lib/format'
import { navigate } from '@/lib/router'
import { CopyReference } from './BillCard'
import { Button, Modal } from './ui'

/** The step after a right swipe: everything needed to pay outside Absher. */
export function HelpSheet({ bill, onClose }: { bill: Bill | null; onClose: () => void }) {
  return (
    <Modal open={!!bill} onClose={onClose} label="خطوات التسديد" className="sm:max-w-[520px]">
      {bill && (
        <div className="px-5 pb-6 pt-8 sm:px-8 sm:pb-8">
          <span className="text-xs font-medium text-brown">شكراً لاهتمامك</span>
          <h3 className="mt-2 text-[22px] font-semibold leading-snug">سدّد الفاتورة مباشرة عبر خدمة الدفع المعتادة</h3>
          <div className="mt-6 rounded-[20px] border border-line p-4 sm:p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">{catOf(bill.category).label} — {bill.company}</span>
              <span className="flex items-baseline gap-1">
                <span className="num text-2xl font-semibold">{jod(bill.amount)}</span>
                <span className="text-sm text-muted">د.أ</span>
              </span>
            </div>
            <CopyReference reference={bill.reference} size="lg" className="mt-4" />
          </div>
          <ol className="mt-6 space-y-4">
            {[
              { i: Landmark, t: 'افتح تطبيق البنك أو المحفظة الإلكترونية، أو خدمة إي فواتيركم.' },
              { i: Search, t: `ابحث عن الجهة المصدرة: ${bill.company}.` },
              { i: Hash, t: 'الصق رقم الفاتورة، وتأكد من الاسم والمبلغ قبل الدفع.' },
            ].map(({ i: I, t }, n) => (
              <li key={n} className="flex items-start gap-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream text-ink">
                  <I className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="pt-1.5 text-[15px] leading-7 text-[#3b3e3b]">{t}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-cream px-4 py-3 text-[13px] leading-6 text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue" strokeWidth={1.75} />
            أبشر لا يستقبل أي أموال ولا يعالج المدفوعات. الدفع يتم بينك وبين الجهة المصدرة مباشرة.
          </p>
          <div className="mt-6 flex gap-2.5">
            <Button className="flex-1" onClick={onClose}>
              متابعة الاكتشاف
            </Button>
            <Button variant="secondary" onClick={() => (onClose(), navigate(`/bill/${bill.id}`))}>
              التفاصيل
              <ArrowUpLeft className="size-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
