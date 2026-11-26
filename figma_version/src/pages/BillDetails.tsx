import { useState } from 'react'
import { ArrowRight, Bookmark, Flag, CalendarDays, Building2, TriangleAlert, ShieldCheck } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { catOf } from '@/lib/data'
import { jod, timeAgo } from '@/lib/format'
import { BillImage } from '@/components/BillImage'
import { CopyReference } from '@/components/BillCard'
import { ReportModal } from '@/components/ReportModal'
import { Button, Badge } from '@/components/ui'

export function BillDetails({ id }: { id?: string }) {
  const { bills, bookmarks, toggleBookmark, isLowPriority, notify } = useStore()
  const [report, setReport] = useState(false)
  const bill = bills.find((b) => b.id === id && b.status === 'active')

  if (!bill)
    return (
      <div className="mx-auto max-w-md px-4 py-28 text-center">
        <h1 className="text-2xl font-semibold">لم نجد هذه الفاتورة</h1>
        <p className="mt-3 text-muted">ربما أُزيلت أو لم تُنشر بعد.</p>
        <Button className="mt-8" onClick={() => navigate('/discover')}>العودة إلى الاكتشاف</Button>
      </div>
    )

  const saved = bookmarks.includes(bill.id)
  const low = isLowPriority(bill.id)

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 lg:px-8 lg:py-12">
      <button onClick={() => history.back()} className="mb-6 flex items-center gap-2 text-[15px] text-muted hover:text-ink">
        <ArrowRight className="size-[18px]" strokeWidth={1.75} />
        رجوع
      </button>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <BillImage bill={bill} className="aspect-[4/5] rounded-[24px] border border-line" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{catOf(bill.category).label}</Badge>
            <span className="text-[13px] text-muted">نُشرت {timeAgo(bill.createdAt)}</span>
          </div>
          {low && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[#f6ecdf] px-4 py-3 text-sm leading-6 text-[#8a5a2b]">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              وصلنا بلاغ بأن هذه الفاتورة سُدّدت أو أن معلوماتها غير صحيحة. لم يتم التحقق من البلاغ، تأكد من المبلغ لدى الجهة المصدرة قبل الدفع.
            </p>
          )}
          <h1 className="mt-5 text-[32px] font-semibold leading-[1.35] lg:text-[42px]">{bill.bio}</h1>
          <div className="mt-6 flex items-baseline gap-2">
            <span className="num text-[48px] font-semibold leading-none">{jod(bill.amount)}</span>
            <span className="text-xl text-muted">د.أ</span>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-white p-4">
              <dt className="flex items-center gap-1.5 text-xs text-muted"><Building2 className="size-3.5" strokeWidth={1.75} />الجهة المصدرة</dt>
              <dd className="mt-1 font-medium">{bill.company}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <dt className="flex items-center gap-1.5 text-xs text-muted"><CalendarDays className="size-3.5" strokeWidth={1.75} />تاريخ الاستحقاق</dt>
              <dd className="num mt-1 font-medium">{bill.dueDate || 'غير محدد'}</dd>
            </div>
          </dl>
          <CopyReference reference={bill.reference} size="lg" className="mt-3" />

          <div className="mt-10 border-t border-line pt-8">
            <span className="text-xs font-medium text-brown">الحكاية</span>
            <p className="mt-4 whitespace-pre-line text-[17px] leading-[2.05] text-[#3b3e3b]">{bill.story}</p>
          </div>

          <div className="mt-10 flex flex-wrap gap-2.5">
            <Button variant="secondary" onClick={() => notify(toggleBookmark(bill.id) ? 'حُفظت الفاتورة في المحفوظات' : 'أُزيلت من المحفوظات')}>
              <Bookmark className="size-4" strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'محفوظة' : 'حفظ'}
            </Button>
            <Button variant="ghost" onClick={() => setReport(true)}>
              <Flag className="size-4" strokeWidth={1.75} />
              إبلاغ
            </Button>
          </div>
          <p className="mt-8 flex items-start gap-2 text-[13px] leading-6 text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue" strokeWidth={1.75} />
            أبشر لا يعالج المدفوعات. استخدم رقم الفاتورة للدفع مباشرة عبر تطبيق البنك أو إي فواتيركم.
          </p>
        </div>
      </div>
      <ReportModal billId={report ? bill.id : null} onClose={() => setReport(false)} />
    </div>
  )
}
