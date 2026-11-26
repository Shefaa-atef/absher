import { BookOpenTextIcon, CornersOutIcon, FlagIcon, WarningIcon } from '@phosphor-icons/react';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { CURRENCY } from '../../../i18n/terms.js';
import { formatAmount } from '../../../utils/format.js';
import { getCategory } from '../../bills/categories.js';
import BillImage from '../../bills/components/BillImage.jsx';

export default function DiscoverBillCard({ bill, onReport, onZoom, onReadStory }) {
  const { tx } = useI18n();
  const category = getCategory(bill.category);
  const CategoryIcon = category.icon;
  const stopDrag = (event) => event.stopPropagation();
  const hasProof = Boolean(bill.image_url || bill.image_kind === 'pdf');
  const proof = bill.image_kind === 'pdf' && bill.image_url ? (
    <a className="discover-bill-proof" href={bill.image_url} target="_blank" rel="noreferrer" onPointerDown={stopDrag} aria-label={tx({ ar: 'افتح ملف الفاتورة', en: 'Open bill file' })}>
      <BillImage bill={bill} /><CornersOutIcon size={15} aria-hidden="true" />
    </a>
  ) : bill.image_url ? (
    <button type="button" className="discover-bill-proof" onPointerDown={stopDrag} onClick={onZoom} aria-label={tx({ ar: 'الصورة كاملة', en: 'Full photo' })}>
      <BillImage bill={bill} /><CornersOutIcon size={15} aria-hidden="true" />
    </button>
  ) : hasProof ? (
    <div className="discover-bill-proof"><BillImage bill={bill} /></div>
  ) : null;

  return (
    <article className={`discover-bill${hasProof ? ' has-proof' : ''}`}>
      {hasProof && <div className="discover-bill-photo">{proof}</div>}
      <div className="discover-bill-content">
        <header className="discover-bill-head">
          <span className="discover-bill-category"><CategoryIcon size={18} aria-hidden="true" />{tx(category.label)}</span>
          <button type="button" className="discover-report" onPointerDown={stopDrag} onClick={onReport} aria-label={tx({ ar: 'إبلاغ عن الفاتورة', en: 'Report this bill' })} title={tx({ ar: 'إبلاغ', en: 'Report' })}>
            <FlagIcon size={18} aria-hidden="true" />
          </button>
        </header>

        <h2 className="discover-bill-bio" dir="auto">{bill.bio}</h2>
        {bill.low_priority && (
          <p className="discover-bill-warning">
            <WarningIcon size={17} aria-hidden="true" />
            {tx({ ar: 'وصلنا بلاغ بأنها سُدّدت أو أن معلوماتها غير دقيقة. تأكد من المبلغ لدى الجهة قبل الدفع.', en: 'Someone reported this as paid or inaccurate. Check the amount with the biller before paying.' })}
          </p>
        )}
        <div className="discover-bill-amount">
          <span>{tx({ ar: 'المبلغ المطلوب', en: 'Amount due' })}</span>
          <strong><bdi>{formatAmount(bill.amount_cents)}</bdi> <small>{tx(CURRENCY)}</small></strong>
        </div>

        <dl className="discover-bill-facts">
          <div><dt>{tx({ ar: 'الجهة المصدرة', en: 'Biller' })}</dt><dd dir="auto">{bill.biller_name}</dd></div>
          {bill.due_date && <div><dt>{tx({ ar: 'آخر موعد للسداد', en: 'Due by' })}</dt><dd><time dateTime={bill.due_date} dir="ltr">{bill.due_date}</time></dd></div>}
        </dl>

        {(bill.story || hasProof) && <div className="discover-bill-bottom">
          {bill.story && (
            <div className="discover-bill-story">
              <button type="button" aria-haspopup="dialog" onPointerDown={stopDrag} onClick={onReadStory}>
                <BookOpenTextIcon size={18} aria-hidden="true" />
                {tx({ ar: 'اقرأ القصة', en: 'Read the story' })}
              </button>
            </div>
          )}
        </div>}
      </div>
    </article>
  );
}
