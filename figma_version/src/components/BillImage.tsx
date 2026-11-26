import { useState } from 'react'
import { FileText, ImageOff } from 'lucide-react'
import type { Bill } from '@/lib/types'
import { catOf } from '@/lib/data'
import { jod } from '@/lib/format'
import { cx } from './ui'

/** Deterministic bar pattern derived from the reference so every bill reads as unique. */
function Barcode({ seed }: { seed: string }) {
  const digits = (seed.replace(/\D/g, '') || '7341').padEnd(12, '3')
  const bars = Array.from({ length: 46 }, (_, i) => 1 + (Number(digits[i % digits.length]) * (i + 3)) % 3)
  return (
    <div className="flex h-[9cqw] items-stretch gap-[0.45cqw]" aria-hidden>
      {bars.map((w, i) => (
        <span key={i} className="bg-[#2b2d2b]" style={{ width: `${w * 0.32}cqw`, opacity: i % 7 === 0 ? 0 : 1 }} />
      ))}
    </div>
  )
}

/**
 * Renders the bill image. Uploaded bills show the applicant's file; seeded mock bills
 * render a printed-paper facsimile with masked personal details.
 */
export function BillImage({ bill, className, fit = 'cover' }: { bill: Pick<Bill, 'image' | 'imageKind' | 'doc' | 'category' | 'company' | 'reference' | 'amount' | 'dueDate'>; className?: string; fit?: 'cover' | 'contain' }) {
  const [failed, setFailed] = useState(false)
  const cat = catOf(bill.category)
  const Icon = cat.icon

  if (bill.image === '') {
    return (
      <div className={cx('grid place-items-center bg-[#f1eee8]', className)}>
        <div className="flex flex-col items-center gap-3 text-[#a3a59f]">
          <ImageOff className="size-7" strokeWidth={1.4} />
          <span className="text-sm">ستظهر صورة فاتورتك هنا</span>
        </div>
      </div>
    )
  }

  if (bill.image && bill.imageKind === 'pdf') {
    return (
      <div className={cx('grid place-items-center bg-[#efebe4]', className)}>
        <div className="flex flex-col items-center gap-3 text-muted">
          <span className="grid size-16 place-items-center rounded-2xl border border-line bg-white">
            <FileText className="size-7 text-blue" strokeWidth={1.5} />
          </span>
          <span className="text-sm">ملف PDF مرفق</span>
        </div>
      </div>
    )
  }

  if (bill.image) {
    return (
      <div className={cx('relative overflow-hidden bg-[#efebe4]', className)}>
        {failed ? (
          <div className="absolute inset-0 grid place-items-center text-muted">
            <div className="flex flex-col items-center gap-2 text-sm">
              <ImageOff className="size-6" strokeWidth={1.5} />
              تعذّر تحميل الصورة
            </div>
          </div>
        ) : (
          <img
            src={bill.image}
            alt={`صورة ${cat.label}`}
            draggable={false}
            onError={() => setFailed(true)}
            className={cx('absolute inset-0 size-full select-none', fit === 'cover' ? 'object-cover object-top' : 'object-contain')}
          />
        )}
      </div>
    )
  }

  const doc = bill.doc ?? { customer: '***', period: '—', issued: '—' }
  const rows: [string, string][] = [
    ['اسم المشترك', doc.customer],
    ['رقم المرجع', bill.reference],
    ['فترة الفاتورة', doc.period],
    ['تاريخ الإصدار', doc.issued],
  ]

  return (
    <div className={cx('relative overflow-hidden bg-[#e9e3da]', className)}>
      {/* soft light falloff, like a photo taken on a table */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_10%,rgba(255,255,255,0.55),transparent_60%)]" />
      <div className="absolute inset-0 flex justify-center px-[9%] py-[7%]" style={{ alignItems: 'safe center' }}>
      <div className="w-full shrink-0 [container-type:inline-size]">
        <div
          className="relative w-full rotate-[-1.6deg] rounded-[0.6cqw] bg-[#fdfcf9] shadow-[0_1px_1px_rgba(0,0,0,0.04),0_18px_30px_-14px_rgba(60,48,30,0.35)]"
          style={{ padding: '7cqw 7cqw' }}
        >
          <div className="flex items-start justify-between gap-[3cqw] border-b border-dashed border-[#d9d4ca]" style={{ paddingBottom: '4.5cqw' }}>
            <div>
              <div className="font-semibold text-[#2b2d2b]" style={{ fontSize: '4.6cqw', lineHeight: 1.3 }}>{bill.company}</div>
              <div className="text-[#8b8d87]" style={{ fontSize: '3.2cqw', marginTop: '1cqw' }}>{cat.label} — نسخة المشترك</div>
            </div>
            <span className="grid shrink-0 place-items-center rounded-[1.6cqw] bg-[#325d79]/10 text-[#325d79]" style={{ width: '10cqw', height: '10cqw' }}>
              <Icon style={{ width: '5.4cqw', height: '5.4cqw' }} strokeWidth={1.6} />
            </span>
          </div>
          <dl style={{ marginTop: '4cqw' }}>
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between text-[#555852]" style={{ fontSize: '3.3cqw', padding: '1.5cqw 0' }}>
                <dt>{k}</dt>
                <dd className="num font-medium text-[#2b2d2b]" dir="ltr">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-[1.2cqw] bg-[#f3f0ea]" style={{ marginTop: '4cqw', padding: '3cqw 3.5cqw' }}>
            {[['قيمة الاستهلاك', 0.82], ['رسوم ثابتة', 0.12], ['ضريبة ورسوم أخرى', 0.06]].map(([k, r]) => (
              <div key={k as string} className="flex justify-between text-[#6b6d68]" style={{ fontSize: '3.1cqw', padding: '0.9cqw 0' }}>
                <span>{k}</span>
                <span className="num" dir="ltr">{jod(bill.amount * (r as number))}</span>
              </div>
            ))}
          </div>
          <div className="flex items-end justify-between border-t border-[#2b2d2b]" style={{ marginTop: '4cqw', paddingTop: '3.5cqw' }}>
            <span className="font-semibold text-[#2b2d2b]" style={{ fontSize: '3.8cqw' }}>المبلغ المستحق</span>
            <span className="num font-bold text-[#2b2d2b]" style={{ fontSize: '6cqw' }} dir="ltr">{jod(bill.amount)} JOD</span>
          </div>
          <div style={{ marginTop: '6cqw' }} dir="ltr">
            <Barcode seed={bill.reference} />
            <div className="num text-[#8b8d87]" style={{ fontSize: '2.8cqw', marginTop: '1.4cqw' }}>{bill.reference}</div>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
