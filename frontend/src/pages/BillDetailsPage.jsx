import { useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, BookmarkSimpleIcon, BuildingsIcon, CalendarBlankIcon, FlagIcon, HandHeartIcon, ShieldCheckIcon, WarningIcon } from '@phosphor-icons/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../components/ui/Toast.jsx';
import { data, device, useSavedBills } from '../data/index.js';
import { localizeDemoBill } from '../data/demoBillTranslations.js';
import BillImage from '../features/bills/components/BillImage.jsx';
import CopyReference from '../features/bills/components/CopyReference.jsx';
import HelpSheet from '../features/bills/components/HelpSheet.jsx';
import ReportModal from '../features/bills/components/ReportModal.jsx';
import { getCategory } from '../features/bills/categories.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { CURRENCY } from '../i18n/terms.js';
import { formatAmount, timeAgo } from '../utils/format.js';

export default function BillDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { tx, lang, isRtl } = useI18n();
  const saved = useSavedBills();
  const [rawBill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [helping, setHelping] = useState(false);
  const BackIcon = isRtl ? ArrowRightIcon : ArrowLeftIcon;

  useEffect(() => {
    let active = true;
    setLoading(true);
    data.bills.get(id)
      .then(({ bill: result }) => active && setBill(result))
      .catch(() => active && setMissing(true))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="page"><div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</div></div>;
  if (missing || !rawBill) {
    return (
      <section className="page">
        <div className="empty-state">
          <h1 className="empty-title">{tx({ ar: 'لم نجد هذه الفاتورة', en: 'We couldn’t find this bill' })}</h1>
          <p>{tx({ ar: 'ربما سُدّدت أو أُزيلت، أو لم تُنشر بعد.', en: 'It may have been paid, removed, or not published yet.' })}</p>
          <Link to="/discover" className="button-primary">{tx({ ar: 'العودة إلى الاكتشاف', en: 'Back to discover' })}</Link>
        </div>
      </section>
    );
  }

  const bill = localizeDemoBill(rawBill, lang);
  const isSaved = saved.includes(bill.id);

  return (
    <section className="page bill-details">
      <button type="button" className="back-link" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/discover'))}>
        <BackIcon size={18} aria-hidden="true" /> {tx({ ar: 'رجوع', en: 'Back' })}
      </button>
      <div className="bill-details-grid">
        <BillImage bill={bill} className="bill-details-image" />
        <div className="bill-details-body">
          <p className="bill-details-meta">
            <span className="tag">{tx(getCategory(bill.category).label)}</span>
            {tx({ ar: 'نُشرت {when}', en: 'Posted {when}' }, { when: timeAgo(bill.created_at, lang) })}
          </p>
          {bill.low_priority && (
            <p className="notice notice-warn">
              <WarningIcon size={20} aria-hidden="true" />
              {tx({ ar: 'وصلنا بلاغ بأن هذه الفاتورة سُدّدت أو أن معلوماتها غير صحيحة. لم يُتحقق من البلاغ، فتأكد من المبلغ لدى الجهة المصدرة قبل الدفع.', en: 'Someone reported this bill as paid or inaccurate. The report isn’t verified, so check the amount with the biller before paying.' })}
            </p>
          )}
          <h1 className="bill-details-title" dir="auto">{bill.bio}</h1>
          <p className="bill-details-amount"><span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> <small>{tx(CURRENCY)}</small></p>
          <dl className="bill-details-facts">
            <div><dt><BuildingsIcon size={18} aria-hidden="true" /> {tx({ ar: 'الجهة المصدرة', en: 'Biller' })}</dt><dd dir="auto">{bill.biller_name}</dd></div>
            <div><dt><CalendarBlankIcon size={18} aria-hidden="true" /> {tx({ ar: 'آخر موعد للسداد', en: 'Due by' })}</dt><dd className={bill.due_date ? 'num' : ''}>{bill.due_date || tx({ ar: 'غير محدد', en: 'Not given' })}</dd></div>
          </dl>
          <CopyReference reference={bill.reference} size="lg" />

          {bill.story && (
            <div className="bill-details-story">
              <h2>{tx({ ar: 'الحكاية', en: 'The story' })}</h2>
              <p dir="auto">{bill.story}</p>
            </div>
          )}

          <div className="bill-details-actions">
            <button type="button" className="button-copper" onClick={() => setHelping(true)}>
              <HandHeartIcon size={20} aria-hidden="true" /> {tx({ ar: 'أريد المساعدة', en: 'I want to help' })}
            </button>
            <button
              type="button"
              className="button-secondary"
              aria-pressed={isSaved}
              onClick={() => notify(device.toggleSaved(bill.id) ? tx({ ar: 'حُفظت الفاتورة في المحفوظات', en: 'Saved' }) : tx({ ar: 'أُزيلت من المحفوظات', en: 'Removed from saved' }))}
            >
              <BookmarkSimpleIcon size={19} weight={isSaved ? 'fill' : 'duotone'} aria-hidden="true" /> {isSaved ? tx({ ar: 'محفوظة', en: 'Saved' }) : tx({ ar: 'حفظ', en: 'Save' })}
            </button>
            <button type="button" className="button-quiet" onClick={() => setReporting(true)}>
              <FlagIcon size={18} aria-hidden="true" /> {tx({ ar: 'إبلاغ', en: 'Report' })}
            </button>
          </div>
          <p className="context-disclaimer">
            <ShieldCheckIcon size={18} aria-hidden="true" />
            {tx({ ar: 'أبشر لا يعالج المدفوعات. استخدم رقم الفاتورة للدفع مباشرة عبر تطبيق البنك أو إي فواتيركم.', en: 'Absher doesn’t process payments. Use the bill number to pay directly in your bank app or eFAWATEERcom.' })}
          </p>
        </div>
      </div>
      <ReportModal billId={reporting ? bill.id : null} onClose={() => setReporting(false)} />
      <HelpSheet bill={helping ? bill : null} onClose={() => setHelping(false)} />
    </section>
  );
}
