import { useState } from 'react';
import { FileTextIcon, ImageBrokenIcon } from '@phosphor-icons/react';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { formatAmount } from '../../../utils/format.js';
import { getCategory } from '../categories.js';

// Bars derived from the reference number, so each printed bill looks different.
function Barcode({ seed }) {
  const digits = (String(seed).replace(/\D/g, '') || '7341').padEnd(12, '3');
  const bars = Array.from({ length: 40 }, (_, index) => 1 + ((Number(digits[index % digits.length]) * (index + 3)) % 3));
  let x = 0;
  return (
    <svg className="bill-doc-barcode" viewBox="0 0 120 18" preserveAspectRatio="none" aria-hidden="true">
      {bars.map((width, index) => {
        const rect = index % 7 === 0 ? null : <rect key={index} x={x} y="0" width={width * 0.9} height="18" />;
        x += width * 0.9 + 1.1;
        return rect;
      })}
    </svg>
  );
}

// The bill's proof: the uploaded photo, a PDF tile, or (for sample bills) a printed facsimile
// with personal details masked, the way real uploads should be.
export default function BillImage({ bill, className = '' }) {
  const { tx } = useI18n();
  const [failed, setFailed] = useState(false);
  const category = getCategory(bill.category);
  const Icon = category.icon;

  if (bill.image_kind === 'pdf') {
    return (
      <div className={`bill-image bill-image-tile ${className}`}>
        <FileTextIcon size={30} aria-hidden="true" />
        <span>{tx({ ar: 'ملف PDF مرفق', en: 'PDF attached' })}</span>
      </div>
    );
  }

  if (bill.image_url) {
    return (
      <div className={`bill-image ${className}`}>
        {failed ? (
          <div className="bill-image-tile">
            <ImageBrokenIcon size={26} aria-hidden="true" />
            <span>{tx({ ar: 'تعذّر تحميل الصورة', en: 'Couldn’t load the photo' })}</span>
          </div>
        ) : (
          <img src={bill.image_url} alt={tx({ ar: 'صورة الفاتورة', en: 'Photo of the bill' })} draggable="false" onError={() => setFailed(true)} />
        )}
      </div>
    );
  }

  const doc = bill.doc ?? { customer: '***', period: '—', issued: '—' };
  return (
    <div className={`bill-image bill-image-doc ${className}`} role="img" aria-label={tx({ ar: 'صورة توضيحية للفاتورة', en: 'Illustration of the bill' })}>
      <div className="bill-doc" dir="rtl" lang="ar">
        <div className="bill-doc-head">
          <div>
            <strong>{bill.biller_name}</strong>
            <small>نسخة المشترك</small>
          </div>
          <span className="bill-doc-icon"><Icon size={14} aria-hidden="true" /></span>
        </div>
        <dl>
          <div><dt>اسم المشترك</dt><dd>{doc.customer}</dd></div>
          <div><dt>رقم المرجع</dt><dd dir="ltr">{bill.reference || '—'}</dd></div>
          <div><dt>فترة الفاتورة</dt><dd>{doc.period}</dd></div>
          <div><dt>تاريخ الإصدار</dt><dd dir="ltr">{doc.issued}</dd></div>
        </dl>
        <div className="bill-doc-total">
          <span>المبلغ المستحق</span>
          <b dir="ltr">{formatAmount(bill.amount_cents)} JOD</b>
        </div>
        <Barcode seed={bill.reference || bill.id || ''} />
      </div>
    </div>
  );
}
