import { Bookmark, ArrowLeft, Trash2 } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { catOf } from '@/lib/data'
import { jod } from '@/lib/format'
import { BillImage } from '@/components/BillImage'
import { Button } from '@/components/ui'

export function Saved() {
  const { bookmarks, bills, toggleBookmark } = useStore()
  const saved = bookmarks.map((id) => bills.find((b) => b.id === id)).filter((b): b is NonNullable<typeof b> => !!b && b.status === 'active')

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 lg:px-8 lg:py-16">
      <h1 className="text-[34px] font-bold lg:text-[44px]">المحفوظات</h1>
      <p className="mt-2 text-[15px] text-muted">الفواتير التي حفظتها تبقى على هذا الجهاز فقط، دون الحاجة إلى حساب.</p>

      {saved.length === 0 ? (
        <div className="mt-12 flex flex-col items-center rounded-[24px] border border-dashed border-[#dcd8d0] px-6 py-20 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-white text-brown shadow-card">
            <Bookmark className="size-6" strokeWidth={1.6} />
          </span>
          <h2 className="mt-6 text-xl font-semibold">لم تحفظ أي فاتورة بعد</h2>
          <p className="mt-2 max-w-sm text-[15px] leading-7 text-muted">اضغط على أيقونة الحفظ في أي بطاقة لتعود إليها لاحقاً.</p>
          <Button className="mt-7" onClick={() => navigate('/discover')}>اكتشف الفواتير</Button>
        </div>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((b) => (
            <li key={b.id} className="group overflow-hidden rounded-[22px] border border-line bg-white transition hover:shadow-card">
              <button onClick={() => navigate(`/bill/${b.id}`)} className="block w-full text-start">
                <BillImage bill={b} className="h-48" />
                <div className="p-5">
                  <span className="text-[13px] text-muted">{catOf(b.category).label}</span>
                  <h3 className="mt-1 text-lg font-semibold">{b.bio}</h3>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="num text-2xl font-semibold">{jod(b.amount)}</span>
                    <span className="text-sm text-muted">د.أ</span>
                  </div>
                </div>
              </button>
              <div className="flex items-center justify-between border-t border-line px-5 py-3">
                <button onClick={() => toggleBookmark(b.id)} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
                  <Trash2 className="size-4" strokeWidth={1.75} />
                  إزالة
                </button>
                <button onClick={() => navigate(`/bill/${b.id}`)} className="flex items-center gap-1.5 text-[13px] font-medium text-blue">
                  التفاصيل
                  <ArrowLeft className="size-4" strokeWidth={1.75} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
