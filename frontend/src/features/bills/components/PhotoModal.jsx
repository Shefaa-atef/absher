import Modal from '../../../components/ui/Modal.jsx';
import { useI18n } from '../../../i18n/I18nProvider.jsx';

// The bill's photo at full size, so a helper can read it before paying.
export default function PhotoModal({ bill, onClose }) {
  const { tx } = useI18n();
  return (
    <Modal open={Boolean(bill)} onClose={onClose} label={tx({ ar: 'صورة الفاتورة', en: 'Bill photo' })} className="photo-sheet">
      {bill && (
        <figure className="photo-full">
          <img src={bill.image_url} alt={tx({ ar: 'صورة الفاتورة كاملة', en: 'Full photo of the bill' })} />
          <figcaption dir="auto">
            {bill.examplePhotoSource ? (
              <a href={bill.examplePhotoSource} target="_blank" rel="noreferrer">
                {tx({ ar: 'مصدر الصورة المرجعية للتجربة', en: 'Source of the demo reference photo' })}
              </a>
            ) : <>{bill.biller_name} · {bill.bio}</>}
          </figcaption>
        </figure>
      )}
    </Modal>
  );
}
