import { useState } from 'react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import { useToast } from '../../../components/ui/Toast.jsx';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { copyText } from '../../../utils/format.js';

// The bill number is all a helper needs to pay at the biller, so it's always one tap away.
export default function CopyReference({ reference, size = 'md' }) {
  const { tx } = useI18n();
  const notify = useToast();
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy(event) {
    event.stopPropagation();
    if (!reference) return;
    if (await copyText(reference)) {
      setCopied(true);
      setFailed(false);
      notify(tx({ ar: 'نسخنا رقم الفاتورة', en: 'Bill number copied' }));
      setTimeout(() => setCopied(false), 1800);
    } else {
      setFailed(true);
    }
  }

  return (
    <div className={`copy-reference copy-reference-${size}`}>
      <span>
        <small>{tx({ ar: 'رقم الفاتورة', en: 'Bill number' })}</small>
        <bdi dir="ltr" className="num">{reference || '— — —'}</bdi>
      </span>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={copy}
        aria-label={tx({ ar: 'نسخ رقم الفاتورة {ref}', en: 'Copy bill number {ref}' }, { ref: reference })}
      >
        {copied ? <CheckIcon size={16} weight="bold" aria-hidden="true" /> : <CopyIcon size={17} aria-hidden="true" />}
        {copied ? tx({ ar: 'نُسخ', en: 'Copied' }) : tx({ ar: 'نسخ', en: 'Copy' })}
      </button>
      {failed && (
        <small className="copy-reference-error" role="alert">
          {tx({ ar: 'تعذّر النسخ. حدّد الرقم وانسخه يدوياً.', en: 'Couldn’t copy. Select the number and copy it by hand.' })}
        </small>
      )}
    </div>
  );
}
