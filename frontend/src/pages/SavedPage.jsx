import { useEffect, useState } from 'react';
import { BookmarkSimpleIcon, TrashIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { data, device, useSavedBills } from '../data/index.js';
import { localizeDemoBill } from '../data/demoBillTranslations.js';
import BillImage from '../features/bills/components/BillImage.jsx';
import { getCategory } from '../features/bills/categories.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { CURRENCY } from '../i18n/terms.js';
import { formatAmount } from '../utils/format.js';

// Saved bills live on this device only. Bills that were paid off or hidden since drop out quietly.
export default function SavedPage() {
  const { tx, lang } = useI18n();
  const saved = useSavedBills();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const savedKey = saved.join(',');

  useEffect(() => {
    let active = true;
    if (!saved.length) {
      setBills([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    data.bills.getMany(saved)
      .then(({ bills: result }) => active && setBills(result))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = bills.filter((bill) => saved.includes(bill.id)).map((bill) => localizeDemoBill(bill, lang));

  return (
    <section className="page saved-page">
      <h1 className="page-title">{tx({ ar: 'المحفوظات', en: 'Saved bills' })}</h1>
      <p className="page-copy">{tx({ ar: 'الفواتير التي حفظتها تبقى على هذا الجهاز فقط، دون الحاجة إلى حساب.', en: 'Bills you save stay on this device only. No account needed.' })}</p>

      {loading ? (
        <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</div>
      ) : error ? (
        <div className="empty-state" role="alert"><h2>{tx({ ar: 'تعذّر تحميل المحفوظات', en: 'Couldn’t load your saved bills' })}</h2></div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon"><BookmarkSimpleIcon size={26} aria-hidden="true" /></span>
          <h2>{tx({ ar: 'لم تحفظ أي فاتورة بعد', en: 'Nothing saved yet' })}</h2>
          <p>{tx({ ar: 'اضغط على أيقونة الحفظ في أي بطاقة لتعود إليها لاحقاً.', en: 'Tap the bookmark on any card to come back to it later.' })}</p>
          <Link to="/discover" className="button-primary">{tx({ ar: 'اكتشف الفواتير', en: 'Discover bills' })}</Link>
        </div>
      ) : (
        <ul className="saved-grid">
          {visible.map((bill) => (
            <li key={bill.id} className="saved-item">
              <Link to={`/bill/${bill.id}`} className="saved-item-link">
                <BillImage bill={bill} className="saved-item-image" />
                <span className="saved-item-body">
                  <small>{tx(getCategory(bill.category).label)} · {bill.biller_name}</small>
                  <strong>{bill.bio}</strong>
                  <span className="saved-item-amount"><span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> {tx(CURRENCY)}</span>
                </span>
              </Link>
              <div className="saved-item-actions">
                <button type="button" className="button-quiet" onClick={() => device.removeSaved(bill.id)}>
                  <TrashIcon size={18} aria-hidden="true" /> {tx({ ar: 'إزالة', en: 'Remove' })}
                </button>
                <Link to={`/bill/${bill.id}`} className="button-quiet">{tx({ ar: 'التفاصيل', en: 'Details' })}</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
