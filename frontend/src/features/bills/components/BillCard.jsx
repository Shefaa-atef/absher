import { useState } from 'react';
import { BookmarkSimpleIcon, BookOpenTextIcon, CornersOutIcon, FlagIcon, WarningIcon } from '@phosphor-icons/react';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { CURRENCY } from '../../../i18n/terms.js';
import { formatAmount } from '../../../utils/format.js';
import { getCategory } from '../categories.js';
import BillImage from './BillImage.jsx';
import CopyReference from './CopyReference.jsx';

// One bill printed as a receipt slip. When the bill has a photo, the photo gets its own pane:
// beside the slip when the card is wide, above it when narrow (container query in global.css).
// Presentational: actions come in as callbacks. Without onReadStory (the create-flow preview),
// the story expands in place. Controls stop pointer events so they don't start a swipe drag.
export default function BillCard({ bill, saved = false, onSave, onReport, onReadStory, onZoom, discover = false, showcase = false }) {
  const { tx } = useI18n();
  const [storyOpen, setStoryOpen] = useState(false);
  const category = getCategory(bill.category);
  const CategoryIcon = category.icon;
  const hasPhoto = Boolean(bill.image_url || bill.image_kind === 'pdf');
  const stopDrag = (event) => event.stopPropagation();
  const act = (handler) => (event) => {
    event.stopPropagation();
    handler();
  };

  const headline = <h2 className="bill-card-bio" dir="auto">{bill.bio || <span className="placeholder">{tx({ ar: 'نبذتك القصيرة', en: 'Your short line' })}</span>}</h2>;

  return (
    <article className={`bill-card${hasPhoto ? ' has-photo' : ''}`}>
      <div className="bill-card-inner">
        {hasPhoto && (
          <div className="bill-card-photo">
            <BillImage bill={bill} />
            {bill.examplePhotoSource && !discover && (
              <span className="bill-photo-example">{tx({ ar: 'صورة مرجعية للتجربة', en: 'Demo reference photo' })}</span>
            )}
            {onZoom && bill.image_url && (
              <button type="button" className="photo-zoom" onPointerDown={stopDrag} onClick={act(onZoom)} aria-label={tx({ ar: 'الصورة كاملة', en: 'Full photo' })}>
                <CornersOutIcon size={16} weight="bold" aria-hidden="true" />
                {!discover && tx({ ar: 'الصورة كاملة', en: 'Full photo' })}
              </button>
            )}
          </div>
        )}

        <div className="bill-card-body">
          <header className="bill-card-head">
            <div className="bill-card-heading">
              <span className="bill-card-category">
                <CategoryIcon size={18} aria-hidden="true" />
                {tx(category.label)}
              </span>
              {showcase && headline}
            </div>
            {showcase && (
              <svg className="showcase-document" viewBox="0 0 116 86" aria-hidden="true">
                <rect x="8" y="5" width="102" height="77" rx="13" fill="var(--mist)" />
                <g transform="rotate(9 69 46)">
                  <rect x="45" y="18" width="48" height="57" rx="2" fill="var(--mist)" stroke="var(--rule-strong)" />
                  <path d="M53 28h31m-31 6h23m-23 7h31" stroke="var(--rule-strong)" strokeWidth="1" />
                </g>
                <g transform="rotate(-8 48 44)">
                  <path d="M25 11h35l11 11v56H25z" fill="var(--slip)" stroke="var(--ink)" strokeWidth="1.2" />
                  <path d="M60 11v11h11" fill="var(--mist)" stroke="var(--ink)" strokeWidth="1.2" strokeLinejoin="round" />
                  <CategoryIcon x={32} y={19} size={13} color="var(--ink)" />
                  <path d="M32 39h31m-31 6h31m-31 6h31m-31 6h31m-11-18v18" stroke="var(--rule-strong)" strokeWidth=".85" />
                  <path d="M32 65h31" stroke="var(--ink)" strokeWidth="1.2" />
                  <path d="M33 69v4m3-4v4m3-4v4m4-4v4m3-4v4m4-4v4m3-4v4m4-4v4" stroke="var(--ink)" strokeWidth=".9" />
                </g>
              </svg>
            )}
            {(onSave || onReport) && (
              <span className="bill-card-tools">
                {onSave && (
                  <button
                    type="button"
                    className={`icon-button${saved ? ' is-on' : ''}`}
                    onPointerDown={stopDrag}
                    onClick={act(onSave)}
                    aria-pressed={saved}
                    aria-label={saved ? tx({ ar: 'إزالة من المحفوظات', en: 'Remove from saved' }) : tx({ ar: 'حفظ لوقت لاحق', en: 'Save for later' })}
                    title={saved ? tx({ ar: 'محفوظة', en: 'Saved' }) : tx({ ar: 'حفظ', en: 'Save' })}
                  >
                    <BookmarkSimpleIcon size={19} weight={saved ? 'fill' : 'duotone'} aria-hidden="true" />
                  </button>
                )}
                {onReport && (
                  <button
                    type="button"
                    className="icon-button"
                    onPointerDown={stopDrag}
                    onClick={act(onReport)}
                    aria-label={tx({ ar: 'إبلاغ عن الفاتورة', en: 'Report this bill' })}
                    title={tx({ ar: 'إبلاغ', en: 'Report' })}
                  >
                    <FlagIcon size={18} aria-hidden="true" />
                  </button>
                )}
              </span>
            )}
          </header>

          {bill.low_priority && (
            <p className="bill-card-warning">
              <WarningIcon size={17} aria-hidden="true" />
              {tx({
                ar: 'وصلنا بلاغ بأنها سُدّدت أو أن معلوماتها غير دقيقة. تأكد من المبلغ لدى الجهة قبل الدفع.',
                en: 'Someone reported this as paid or inaccurate. Check the amount with the biller before paying.',
              })}
            </p>
          )}

          {!showcase && headline}

          <dl className="bill-card-lines">
            <div>
              <dt>{tx({ ar: 'الجهة المصدرة', en: 'Biller' })}</dt>
              <dd dir="auto">{bill.biller_name}</dd>
            </div>
            {bill.due_date && (
              <div>
                <dt>{tx({ ar: 'آخر موعد للسداد', en: 'Due by' })}</dt>
                <dd><time className="num" dateTime={bill.due_date} dir="ltr">{bill.due_date}</time></dd>
              </div>
            )}
          </dl>

          <div className="bill-card-total">
            <span>{tx({ ar: 'المبلغ المطلوب', en: 'Amount due' })}</span>
            <strong className="bill-card-amount">
              <span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span>
              <small>{tx(CURRENCY)}</small>
            </strong>
          </div>

          <CopyReference reference={bill.reference} />

          {(bill.story || !onReadStory) && (
            <div className="bill-card-story-section">
              <button
                type="button"
                className="bill-card-story-toggle"
                aria-expanded={onReadStory ? undefined : storyOpen}
                onPointerDown={stopDrag}
                onClick={act(() => (onReadStory ? onReadStory() : setStoryOpen((open) => !open)))}
              >
                <BookOpenTextIcon size={18} aria-hidden="true" />
                {!onReadStory && storyOpen ? tx({ ar: 'إخفاء القصة', en: 'Hide the story' }) : tx({ ar: 'اقرأ القصة', en: 'Read the story' })}
              </button>
              {!onReadStory && storyOpen && (
                <p className="bill-card-story" dir="auto">
                  {bill.story || <span className="placeholder">{tx({ ar: 'ستظهر قصتك الكاملة هنا.', en: 'Your full story will appear here.' })}</span>}
                </p>
              )}
            </div>
          )}

          {!discover && (
            <p className="bill-card-disclaimer">
              {tx({ ar: 'يتم السداد مباشرة لدى الجهة المصدرة، وليس عبر أبشر.', en: 'Payment goes straight to the biller, never through Absher.' })}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
