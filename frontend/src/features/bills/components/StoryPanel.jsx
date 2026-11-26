import { HandHeartIcon } from '@phosphor-icons/react';
import Modal from '../../../components/ui/Modal.jsx';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { CURRENCY } from '../../../i18n/terms.js';
import { formatAmount } from '../../../utils/format.js';
import { getCategory } from '../categories.js';
import BillImage from './BillImage.jsx';

export default function StoryPanel({ bill, onClose, onHelp }) {
  const { tx } = useI18n();
  return (
    <Modal open={Boolean(bill)} onClose={onClose} label={tx({ ar: 'القصة الكاملة', en: 'The full story' })} className="story-dialog">
      {bill && (
        <div className="story-panel">
          <div className="story-panel-summary">
            {(bill.image_url || bill.image_kind === 'pdf') && <BillImage bill={bill} className="story-panel-thumb" />}
            <div>
              <span>{tx(getCategory(bill.category).label)} · {bill.biller_name}</span>
              <strong><span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> {tx(CURRENCY)}</strong>
            </div>
          </div>
          <article className="story-panel-body">
            <h2 dir="auto">{bill.bio}</h2>
            <p dir="auto">{bill.story}</p>
          </article>
          <footer className="story-panel-footer">
            {onHelp && (
              <button type="button" className="button-copper" onClick={onHelp} data-autofocus>
                <HandHeartIcon size={20} aria-hidden="true" />
                {tx({ ar: 'أريد المساعدة في هذه الفاتورة', en: 'I want to help with this bill' })}
              </button>
            )}
          </footer>
        </div>
      )}
    </Modal>
  );
}
