import { useEffect, useState } from 'react';
import { ChartPieSliceIcon, CheckCircleIcon, CheckIcon, InfoIcon, ShieldWarningIcon } from '@phosphor-icons/react';
import Modal from '../../../components/ui/Modal.jsx';
import { data } from '../../../data/index.js';
import { useI18n } from '../../../i18n/I18nProvider.jsx';

const OPTIONS = [
  {
    id: 'paid',
    title: { ar: 'دفعت الفاتورة', en: 'I paid this bill' },
    text: { ar: 'سدّدت المبلغ كاملاً خارج أبشر.', en: 'I paid the full amount outside Absher.' },
    icon: CheckCircleIcon,
  },
  {
    id: 'partial',
    title: { ar: 'دفعت جزءاً منها', en: 'I paid part of it' },
    text: { ar: 'سدّدت جزءاً من المبلغ، وسنطلب من صاحبها تحديثه.', en: 'I paid some of it. We’ll ask the owner to update the amount.' },
    icon: ChartPieSliceIcon,
  },
  {
    id: 'false',
    title: { ar: 'معلومات غير صحيحة', en: 'Wrong information' },
    text: { ar: 'الفاتورة أو رقمها غير صحيح أو غير موجود.', en: 'The bill or its number is wrong or doesn’t exist.' },
    icon: ShieldWarningIcon,
  },
];

const RESULT = {
  paid: { ar: 'تنتقل الفاتورة إلى آخر قائمة الاكتشاف حتى يُتأكد من البلاغ، ولن تُحذف.', en: 'The bill moves to the end of the list until the report is checked. It isn’t deleted.' },
  partial: { ar: 'أرسلنا تنبيهاً لصاحب الفاتورة ليحدّث المبلغ المتبقي.', en: 'We’ve asked the owner to update the remaining amount.' },
  false: { ar: 'تنتقل الفاتورة إلى آخر القائمة، ويراجعها فريق أبشر.', en: 'The bill moves to the end of the list and the Absher team will review it.' },
};

// Anonymous report. One per type per bill from this browser, and a few per ten minutes.
export default function ReportModal({ billId, onClose }) {
  const { tx, txError } = useI18n();
  const [type, setType] = useState(null);
  const [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const { max, windowMinutes } = data.reports.limits;

  useEffect(() => {
    if (!billId) return;
    setType(null);
    setNote('');
    setResult(null);
    setError('');
  }, [billId]);

  async function submit() {
    setPending(true);
    setError('');
    try {
      setResult(await data.reports.submit(billId, type, note));
    } catch (submitError) {
      setError(txError(submitError, { ar: 'تعذّر إرسال البلاغ. حاول مرة أخرى.', en: 'Couldn’t send the report. Try again.' }));
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open={Boolean(billId)} onClose={onClose} label={tx({ ar: 'الإبلاغ عن فاتورة', en: 'Report a bill' })}>
      {result ? (
        <div className="sheet-body sheet-result">
          <span className={`result-icon${result === 'ok' ? ' is-ok' : ''}`}>
            {result === 'ok' ? <CheckIcon size={26} weight="bold" aria-hidden="true" /> : <InfoIcon size={26} aria-hidden="true" />}
          </span>
          <h2 className="sheet-title">
            {result === 'ok'
              ? tx({ ar: 'وصلنا بلاغك', en: 'Report received' })
              : result === 'duplicate'
                ? tx({ ar: 'أرسلت هذا البلاغ من قبل', en: 'You already sent this report' })
                : tx({ ar: 'أرسلت بلاغات كثيرة', en: 'Too many reports' })}
          </h2>
          <p>
            {result === 'ok'
              ? tx(RESULT[type])
              : result === 'duplicate'
                ? tx({ ar: 'لا يمكن إرسال البلاغ نفسه عن الفاتورة نفسها أكثر من مرة من هذا المتصفح.', en: 'Each report can be sent once per bill from this browser.' })
                : tx({ ar: 'للحد من البلاغات العشوائية، يمكن إرسال {max} بلاغات كل {minutes} دقائق. حاول لاحقاً.', en: 'To limit spam, you can send {max} reports every {minutes} minutes. Try again later.' }, { max, minutes: windowMinutes })}
          </p>
          {result === 'ok' && (
            <p className="sheet-fineprint">
              {tx({ ar: 'البلاغات ادعاءات غير موثّقة، ولا تعني أن الدفع قد تمّ التحقق منه.', en: 'Reports are unverified claims. They don’t mean a payment was confirmed.' })}
            </p>
          )}
          <button type="button" className="button-secondary" onClick={onClose} data-autofocus>{tx({ ar: 'حسناً', en: 'OK' })}</button>
        </div>
      ) : (
        <div className="sheet-body">
          <h2 className="sheet-title">{tx({ ar: 'ماذا حدث مع هذه الفاتورة؟', en: 'What happened with this bill?' })}</h2>
          <p className="sheet-lede">{tx({ ar: 'بلاغك يُبقي الفواتير دقيقة للجميع. لا تحتاج إلى حساب.', en: 'Your report keeps bills accurate for everyone. No account needed.' })}</p>
          <div className="report-options" role="radiogroup" aria-label={tx({ ar: 'نوع البلاغ', en: 'Report type' })}>
            {OPTIONS.map(({ id, title, text, icon: Icon }) => (
              <button type="button" key={id} role="radio" aria-checked={type === id} className={`report-option${type === id ? ' is-selected' : ''}`} onClick={() => setType(id)}>
                <Icon size={24} aria-hidden="true" />
                <span>
                  <strong>{tx(title)}</strong>
                  <small>{tx(text)}</small>
                </span>
              </button>
            ))}
          </div>
          <label className="report-note">
            <span className="form-label">{tx({ ar: 'ملاحظة', en: 'Note' })} <small>{tx({ ar: 'اختياري', en: 'optional' })}</small></span>
            <textarea
              className="form-control"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 300))}
              placeholder={type === 'partial' ? tx({ ar: 'مثلاً: دفعت 20 ديناراً', en: 'For example: I paid 20 JOD' }) : tx({ ar: 'أضف أي تفاصيل تساعدنا', en: 'Anything that helps us check' })}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="button" className="button-primary sheet-submit" disabled={!type || pending} onClick={submit}>
            {pending ? tx({ ar: 'جارٍ الإرسال…', en: 'Sending…' }) : tx({ ar: 'أرسل البلاغ', en: 'Send report' })}
          </button>
        </div>
      )}
    </Modal>
  );
}
