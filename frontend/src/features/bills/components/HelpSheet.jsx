import { BankIcon, HashIcon, MagnifyingGlassIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import Modal from '../../../components/ui/Modal.jsx';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { CURRENCY } from '../../../i18n/terms.js';
import { formatAmount } from '../../../utils/format.js';
import { getCategory } from '../categories.js';
import CopyReference from './CopyReference.jsx';

// The step after "I want to help": everything needed to pay the biller outside Absher.
export default function HelpSheet({ bill, onClose }) {
  const { tx } = useI18n();
  return (
    <Modal open={Boolean(bill)} onClose={onClose} label={tx({ ar: 'خطوات التسديد', en: 'How to pay' })} className="help-sheet">
      {bill && (
        <div className="sheet-body">
          <span className="stamp-mark stamp-mark-small" aria-hidden="true"><span>{tx({ ar: 'أبشر', en: 'Absher' })}</span></span>
          <h2 className="sheet-title">{tx({ ar: 'سدّدها مباشرة لدى الجهة، بثلاث خطوات', en: 'Pay the biller directly, in three steps' })}</h2>
          <div className="help-sheet-bill">
            <div>
              <span>{tx(getCategory(bill.category).label)} · {bill.biller_name}</span>
              <strong><span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> {tx(CURRENCY)}</strong>
            </div>
            <CopyReference reference={bill.reference} size="lg" />
          </div>
          <ol className="help-steps">
            <li>
              <BankIcon size={22} aria-hidden="true" />
              <span>{tx({ ar: 'افتح تطبيق البنك أو المحفظة الإلكترونية، أو خدمة إي فواتيركم.', en: 'Open your banking or wallet app, or eFAWATEERcom.' })}</span>
            </li>
            <li>
              <MagnifyingGlassIcon size={22} aria-hidden="true" />
              <span>{tx({ ar: 'ابحث عن الجهة المصدرة: ', en: 'Find the biller: ' })}<strong dir="auto">{bill.biller_name}</strong></span>
            </li>
            <li>
              <HashIcon size={22} aria-hidden="true" />
              <span>{tx({ ar: 'الصق رقم الفاتورة، وتأكد من الاسم والمبلغ قبل الدفع.', en: 'Paste the bill number, and check the name and amount before you pay.' })}</span>
            </li>
          </ol>
          <p className="sheet-note">
            <ShieldCheckIcon size={18} aria-hidden="true" />
            {tx({ ar: 'أبشر لا يستقبل أي أموال ولا يعالج المدفوعات. الدفع بينك وبين الجهة المصدرة مباشرة.', en: 'Absher never receives or processes money. Payment is between you and the biller.' })}
          </p>
          <div className="sheet-actions">
            <button type="button" className="button-primary" onClick={onClose} data-autofocus>{tx({ ar: 'متابعة الاكتشاف', en: 'Keep browsing' })}</button>
            <Link to={`/bill/${bill.id}`} className="button-quiet" onClick={onClose}>{tx({ ar: 'صفحة الفاتورة', en: 'Bill page' })}</Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
