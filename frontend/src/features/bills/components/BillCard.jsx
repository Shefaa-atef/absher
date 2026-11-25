import { useState } from 'react';
import { formatMoney } from '../../../utils/format.js';
import { BookOpen, CalendarDays, Check, Copy, FileText } from 'lucide-react';

// One bill as shown in the swipe deck. Keep it presentational: no data fetching here.
export default function BillCard({ bill }) {
  const [referenceCopied, setReferenceCopied] = useState(false);
  const [referenceError, setReferenceError] = useState('');
  const [storyExpanded, setStoryExpanded] = useState(false);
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

  async function copyReference(event) {
    event.stopPropagation();
    setReferenceError('');
    try {
      await navigator.clipboard.writeText(bill.reference);
      setReferenceCopied(true);
    } catch {
      setReferenceError('تعذّر نسخ الرقم. حدده يدوياً.');
    }
  }

  return (
    <article className="bill-card">
      <div className="bill-card-art" aria-hidden="true">
        {bill.previewImage ? (
          <img className="bill-card-photo" src={bill.previewImage} alt="" />
        ) : (
          <div className="bill-art-document">
            <span className="bill-art-brand">Absher</span>
            <FileText size={34} strokeWidth={1.3} />
            <span className="bill-art-lines"><i /><i /><i /></span>
          </div>
        )}
      </div>
      <div className="bill-card-content">
        <div className="bill-card-heading">
          <span className="bill-card-category">{categories[bill.category] ?? categories.other}</span>
          {bill.status && <span className="bill-card-status">فاتورة منشورة</span>}
        </div>
        {bill.bio && <h2 className="bill-card-bio">{bill.bio}</h2>}
        <p className="bill-card-eyebrow">الجهة المصدرة</p>
        <p className="bill-card-biller">{bill.biller_name}</p>
        <p className="bill-card-eyebrow">المبلغ المطلوب</p>
        <p className="bill-card-amount num">{formatMoney(bill.amount_cents, bill.currency)}</p>
        {bill.reference && (
          <div className="bill-card-reference">
            <span><small>رقم الفاتورة</small><bdi dir="ltr" className="num">{bill.reference}</bdi></span>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={copyReference}>
              {referenceCopied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {referenceCopied ? 'تم النسخ' : 'نسخ'}
            </button>
            {referenceError && <small className="bill-reference-error" role="alert">{referenceError}</small>}
          </div>
        )}
        {bill.due_date && (
          <p className="bill-card-due"><CalendarDays size={16} aria-hidden="true" /> آخر موعد للسداد: <time dateTime={bill.due_date}>{bill.due_date}</time></p>
        )}
        {bill.story && (
          <div className="bill-card-story-section">
            <button
              type="button"
              className="bill-card-story-toggle"
              aria-expanded={storyExpanded}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); setStoryExpanded((expanded) => !expanded); }}
            >
              <BookOpen size={16} aria-hidden="true" />
              {storyExpanded ? 'إخفاء القصة' : 'اقرأ القصة'}
            </button>
            {storyExpanded && <p className="bill-card-story is-expanded">{bill.story}</p>}
          </div>
        )}
        <p className="bill-card-disclaimer">يتم السداد مباشرة لدى الجهة المصدرة، وليس عبر أبشر.</p>
      </div>
    </article>
  );
}
