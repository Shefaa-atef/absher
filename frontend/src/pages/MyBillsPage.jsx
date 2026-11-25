import { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Plus, RotateCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { billsApi } from '../features/bills/api.js';
import { formatMoney } from '../utils/format.js';

const categories = {
  electricity: 'كهرباء',
  water: 'مياه',
  gas: 'غاز',
  internet: 'إنترنت',
  phone: 'اتصالات',
  rent: 'إيجار',
  medical: 'علاج',
  education: 'تعليم',
  other: 'أخرى',
};

const statuses = {
  draft: ['مسودة', 'status-neutral'],
  pending_review: ['قيد المراجعة', 'status-pending'],
  open: ['منشورة', 'status-open'],
  funded: ['مكتملة', 'status-open'],
  paid: ['مدفوعة', 'status-open'],
  rejected: ['تحتاج إلى تعديل', 'status-neutral'],
  expired: ['منتهية', 'status-neutral'],
};

export default function MyBillsPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    billsApi.mine()
      .then(({ bills: result }) => {
        if (active) setBills(result ?? []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'تعذّر تحميل فواتيرك.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [reloadKey]);

  return (
    <section className="page my-bills-page">
      <div className="my-bills-heading">
        <div>
          <span className="page-kicker">مساحة خاصة بك</span>
          <h1 className="page-title">فواتيري</h1>
          <p className="page-copy">تابع حالة الفواتير التي شاركتها مع أبشر.</p>
        </div>
        <Link to="/bills/new" className="button-primary"><Plus size={18} aria-hidden="true" /> أضف فاتورة</Link>
      </div>

      {loading ? (
        <div className="panel page-loading" aria-busy="true"><span className="loading-mark" />جارٍ تحميل فواتيرك...</div>
      ) : error ? (
        <div className="empty-state panel" role="alert">
          <h2>تعذّر تحميل فواتيرك</h2>
          <p>{error}</p>
          <button type="button" className="button-secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <RotateCw size={17} aria-hidden="true" /> حاول مجدداً
          </button>
        </div>
      ) : bills.length === 0 ? (
        <div className="empty-state panel">
          <span className="empty-icon"><FileText size={23} aria-hidden="true" /></span>
          <h2>لم تضف أي فاتورة بعد</h2>
          <p>أضف تفاصيل الفاتورة لمتابعة حالتها بعد إرسالها للمراجعة.</p>
          <Link to="/bills/new" className="button-primary">أضف فاتورتك <ArrowLeft size={17} aria-hidden="true" /></Link>
        </div>
      ) : (
        <ul className="my-bills-list">
          {bills.map((bill) => {
            const [status, statusClass] = statuses[bill.status] ?? ['قيد التحديث', 'status-neutral'];
            return (
              <li className="my-bill-row panel" key={bill.id}>
                <span className="my-bill-icon"><FileText size={20} aria-hidden="true" /></span>
                <div className="my-bill-details">
                  <div className="my-bill-meta">
                    <span className={`bill-status ${statusClass}`}>{status}</span>
                    <span>{categories[bill.category] ?? categories.other}</span>
                  </div>
                  <h2>{bill.bio || bill.biller_name}</h2>
                  <p className="my-bill-reference">{bill.biller_name} · رقم <bdi dir="ltr" className="num">{bill.reference || '—'}</bdi></p>
                  {bill.story && <p>{bill.story}</p>}
                </div>
                <div className="my-bill-amount">
                  <span>{formatMoney(bill.amount_cents, bill.currency)}</span>
                  {bill.due_date && <small>موعد السداد: {bill.due_date}</small>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
