import { useEffect, useState } from 'react'
import { CircleCheckBig, PieChart, ShieldAlert, Check, Info } from 'lucide-react'
import type { ReportType } from '@/lib/types'
import { useStore, RATE_LIMIT, type ReportResult } from '@/lib/store'
import { Button, Modal, cx } from './ui'

const OPTIONS: { id: ReportType; title: string; text: string; icon: typeof PieChart }[] = [
  { id: 'paid', title: 'دفعت الفاتورة', text: 'سدّدت المبلغ كاملاً خارج أبشر.', icon: CircleCheckBig },
  { id: 'partial', title: 'دفعت جزءاً منها', text: 'سدّدت جزءاً من المبلغ، وسنطلب من صاحبها تحديثه.', icon: PieChart },
  { id: 'false', title: 'معلومات غير صحيحة', text: 'الفاتورة أو رقمها غير صحيح أو غير موجود.', icon: ShieldAlert },
]

const RESULT: Record<ReportType, string> = {
  paid: 'شكراً لك. ستنتقل الفاتورة إلى آخر قائمة الاكتشاف حتى يتم التأكد، ولن تُحذف.',
  partial: 'شكراً لك. أرسلنا تنبيهاً لصاحب الفاتورة ليحدّث المبلغ المتبقي.',
  false: 'شكراً لك. ستنتقل الفاتورة إلى آخر القائمة، وسيراجعها فريق أبشر.',
}

export function ReportModal({ billId, onClose }: { billId: string | null; onClose: () => void }) {
  const { submitReport } = useStore()
  const [type, setType] = useState<ReportType | null>(null)
  const [note, setNote] = useState('')
  const [result, setResult] = useState<ReportResult | null>(null)

  useEffect(() => {
    if (billId) {
      setType(null)
      setNote('')
      setResult(null)
    }
  }, [billId])

  return (
    <Modal open={!!billId} onClose={onClose} label="الإبلاغ عن فاتورة">
      {result ? (
        <div className="px-6 pb-7 pt-12 text-center sm:px-10">
          <span className={cx('mx-auto grid size-14 place-items-center rounded-full', result === 'ok' ? 'bg-blue/10 text-blue' : 'bg-sand text-[#8a5a2b]')}>
            {result === 'ok' ? <Check className="size-6" strokeWidth={2} /> : <Info className="size-6" strokeWidth={1.75} />}
          </span>
          <h3 className="mt-5 text-xl font-semibold">
            {result === 'ok' ? 'وصلنا بلاغك' : result === 'duplicate' ? 'سبق أن أرسلت هذا البلاغ' : 'أرسلت بلاغات كثيرة'}
          </h3>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-7 text-muted">
            {result === 'ok'
              ? RESULT[type!]
              : result === 'duplicate'
                ? 'لا يمكن إرسال البلاغ نفسه عن الفاتورة نفسها أكثر من مرة من هذا المتصفح.'
                : `للحد من البلاغات العشوائية، يمكن إرسال ${RATE_LIMIT.max} بلاغات كل ${RATE_LIMIT.windowMs / 60000} دقائق. حاول لاحقاً.`}
          </p>
          {result === 'ok' && <p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-[#9a9c96]">البلاغات ادعاءات غير موثّقة، ولا تعني أن الدفع قد تمّ التحقق منه.</p>}
          <Button variant="secondary" className="mt-7 w-full" onClick={onClose}>
            حسناً
          </Button>
        </div>
      ) : (
        <div className="px-5 pb-6 pt-7 sm:px-8 sm:pb-8">
          <h3 className="text-xl font-semibold">الإبلاغ عن الفاتورة</h3>
          <p className="mt-2 text-[15px] leading-7 text-muted">ساعدنا في إبقاء الفواتير دقيقة. لا تحتاج إلى حساب.</p>
          <div className="mt-6 space-y-2.5" role="radiogroup">
            {OPTIONS.map((o) => {
              const on = type === o.id
              return (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={on}
                  onClick={() => setType(o.id)}
                  className={cx(
                    'flex w-full items-start gap-4 rounded-2xl border p-4 text-start transition',
                    on ? 'border-blue bg-blue/[0.04] ring-4 ring-blue/10' : 'border-line hover:border-[#d6d3cc]',
                  )}
                >
                  <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', on ? 'bg-blue text-white' : 'bg-cream text-ink')}>
                    <o.icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="pt-0.5">
                    <span className="block font-semibold">{o.title}</span>
                    <span className="mt-1 block text-sm leading-6 text-muted">{o.text}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <label className="mt-5 block">
            <span className="text-sm font-medium">ملاحظة <span className="font-normal text-muted">(اختياري)</span></span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 300))}
              rows={3}
              placeholder={type === 'partial' ? 'مثلاً: دفعت 20 ديناراً' : 'أضف أي تفاصيل تساعدنا'}
              className="mt-2 w-full resize-none rounded-[14px] border border-line px-4 py-3 text-[15px] outline-none focus:border-blue focus:ring-4 focus:ring-blue/10"
            />
          </label>
          <Button className="mt-5 w-full" size="lg" disabled={!type} onClick={() => setResult(submitReport(billId!, type!, note))}>
            إرسال البلاغ
          </Button>
        </div>
      )}
    </Modal>
  )
}
