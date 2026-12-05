// import { useEffect, useMemo, useRef, useState } from 'react';
// import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, BookmarkSimpleIcon, HandHeartIcon, StackIcon, XIcon } from '@phosphor-icons/react';
// import { motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
// import { Link } from 'react-router-dom';
// import { useToast } from '../../../components/ui/Toast.jsx';
// import { data, device, useSavedBills } from '../../../data/index.js';
// import { useI18n } from '../../../i18n/I18nProvider.jsx';
// import HelpSheet from '../../bills/components/HelpSheet.jsx';
// import PhotoModal from '../../bills/components/PhotoModal.jsx';
// import ReportModal from '../../bills/components/ReportModal.jsx';
// import StoryPanel from '../../bills/components/StoryPanel.jsx';
// import DiscoverBillCard from './DiscoverBillCard.jsx';
// import SwipeCard from './SwipeCard.jsx';

// // The Discover deck. Bills with "paid" or "false" reports come last, after a divider card that says why.
// // Right swipe (or →) opens the payment steps; left (or ←) skips. Enter reads the story, S saves,
// // Backspace undoes. Key the component by the active filters so the order is rebuilt when they change.
// export default function SwipeDeck({ bills, onState, onClearFilters }) {
//   const { tx } = useI18n();
//   const notify = useToast();
//   const saved = useSavedBills();
//   const items = useMemo(() => {
//     const normal = bills.filter((bill) => !bill.low_priority).map((bill) => ({ kind: 'bill', id: bill.id, bill }));
//     const low = bills.filter((bill) => bill.low_priority).map((bill) => ({ kind: 'bill', id: bill.id, bill }));
//     return [...normal, ...(low.length ? [{ kind: 'divider', id: 'divider', count: low.length }] : []), ...low];
//   }, [bills]);

//   const [index, setIndex] = useState(0);
//   const [history, setHistory] = useState([]);
//   const [enterFrom, setEnterFrom] = useState(null);
//   const [story, setStory] = useState(null);
//   const [reportId, setReportId] = useState(null);
//   const [help, setHelp] = useState(null);
//   const [photo, setPhoto] = useState(null);
//   const [announcement, setAnnouncement] = useState('');
//   const cardRef = useRef(null);
//   const progress = useMotionValue(0);
//   const reduceMotion = useReducedMotion();
//   const backScale = useTransform(progress, [0, 1], [0.96, 0.99]);
//   const backY = useTransform(progress, [0, 1], [12, 4]);
//   const farScale = useTransform(progress, [0, 1], [0.92, 0.96]);
//   const farY = useTransform(progress, [0, 1], [22, 12]);

//   const top = items[index];
//   const current = top?.kind === 'bill' ? top.bill : null;
//   const done = index >= items.length;
//   const modalOpen = Boolean(story || reportId || help || photo);
//   const dividerIndex = items.findIndex((item) => item.kind === 'divider');
//   const position = Math.min(index + 1 - (dividerIndex > -1 && index > dividerIndex ? 1 : 0), bills.length);
//   const isSaved = Boolean(current && saved.includes(current.id));

//   useEffect(() => {
//     onState?.({ position, total: bills.length, inLowGroup: dividerIndex > -1 && index >= dividerIndex, done });
//   }, [index, bills.length]); // eslint-disable-line react-hooks/exhaustive-deps

//   function advance(direction) {
//     const item = items[index];
//     setHistory((list) => [...list, { index, direction }]);
//     setEnterFrom(null);
//     setStory(null);
//     setIndex((value) => value + 1);
//     if (item?.kind !== 'bill') return;
//     data.swipes.record(item.bill.id, direction);
//     if (direction === 'pay') {
//       setHelp(item.bill);
//       setAnnouncement(tx({ ar: 'اخترت المساعدة. هذه خطوات التسديد.', en: 'You chose to help. Here’s how to pay.' }));
//     } else {
//       setAnnouncement(tx({ ar: 'تم التخطي. الفاتورة التالية.', en: 'Skipped. Next bill.' }));
//     }
//   }

//   function undo() {
//     if (!history.length) return;
//     const last = history[history.length - 1];
//     setHistory((list) => list.slice(0, -1));
//     setEnterFrom(last.direction);
//     setStory(null);
//     setIndex(last.index);
//     setAnnouncement(tx({ ar: 'رجعت إلى الفاتورة السابقة.', en: 'Back to the previous bill.' }));
//   }

//   function toggleSave(bill) {
//     notify(device.toggleSaved(bill.id) ? tx({ ar: 'حُفظت الفاتورة في المحفوظات', en: 'Saved' }) : tx({ ar: 'أُزيلت من المحفوظات', en: 'Removed from saved' }));
//   }

//   function restart() {
//     setIndex(0);
//     setHistory([]);
//     setEnterFrom(null);
//     setStory(null);
//   }

//   useEffect(() => {
//     const onKey = (event) => {
//       if (modalOpen || event.target.closest?.('input, textarea, select, [role=dialog]')) return;
//       if (event.key === 'ArrowRight') {
//         event.preventDefault();
//         cardRef.current?.swipe('pay');
//       } else if (event.key === 'ArrowLeft') {
//         event.preventDefault();
//         cardRef.current?.swipe('pass');
//       } else if (event.key === 'Enter' && current?.story && !event.target.closest?.('button, a')) {
//         setStory(current);
//       } else if ((event.key === 's' || event.key === 'S' || event.key === 'س') && current) {
//         toggleSave(current);
//       } else if (event.key === 'Backspace') {
//         event.preventDefault();
//         undo();
//       }
//     };
//     window.addEventListener('keydown', onKey);
//     return () => window.removeEventListener('keydown', onKey);
//   });

//   const renderItem = (item) =>
//     item.kind === 'divider' ? (
//       <DividerCard count={item.count} onContinue={() => cardRef.current?.swipe('pass')} />
//     ) : (
//       <DiscoverBillCard
//         bill={item.bill}
//         onReport={() => setReportId(item.bill.id)}
//         onZoom={() => setPhoto(item.bill)}
//         onReadStory={() => setStory(item.bill)}
//       />
//     );

//   return (
//     <div className={`deck${current && (current.image_url || current.image_kind === 'pdf') ? ' deck-with-proof' : ''}`}>
//       <div className="deck-stage">
//         {items.length === 0 ? (
//           <div className="deck-state">
//             <h2>{tx({ ar: 'لا توجد فواتير مطابقة', en: 'No bills match' })}</h2>
//             <p>{tx({ ar: 'جرّب تصنيفاً أو نطاق مبلغ مختلفاً.', en: 'Try another category or amount range.' })}</p>
//             {onClearFilters && <button type="button" className="button-secondary" onClick={onClearFilters}>{tx({ ar: 'إظهار كل الفواتير', en: 'Show all bills' })}</button>}
//           </div>
//         ) : done ? (
//           <div className="deck-state">
//             <h2>{tx({ ar: 'وصلت إلى آخر الفواتير', en: 'You’ve seen every bill' })}</h2>
//             <p>{tx({ ar: 'شكراً لوقتك. ارجع إلى ما حفظته، أو ابدأ الجولة من جديد.', en: 'Thanks for your time. Go back to what you saved, or start again.' })}</p>
//             <div className="deck-state-actions">
//               <button type="button" className="button-primary" onClick={restart}><ArrowClockwiseIcon size={18} aria-hidden="true" /> {tx({ ar: 'ابدأ من جديد', en: 'Start again' })}</button>
//               <Link to="/saved" className="button-secondary">{tx({ ar: 'المحفوظات', en: 'Saved' })} ({saved.length})</Link>
//             </div>
//           </div>
//         ) : (
//           <div className="deck-stack">
//             {items[index + 2] && <motion.div className="discover-stack-back is-far" aria-hidden="true" style={reduceMotion ? undefined : { scale: farScale, y: farY }} />}
//             {items[index + 1] && <motion.div className="discover-stack-back" aria-hidden="true" style={reduceMotion ? undefined : { scale: backScale, y: backY }} />}
//             <SwipeCard ref={cardRef} key={`${top.id}-${index}`} threshold={120} enterFrom={enterFrom} stamp={top.kind === 'bill'} interactive={!modalOpen} feedback="discover" progress={progress} onSwipe={advance}>
//               {renderItem(top)}
//             </SwipeCard>
//           </div>
//         )}
//       </div>

//       <div className="deck-ticket" dir="ltr" role="group" aria-label={tx({ ar: 'إجراءات الفاتورة', en: 'Bill actions' })}>
//         <button type="button" className="deck-stub deck-stub-skip" onClick={() => cardRef.current?.swipe('pass')} disabled={done || modalOpen}>
//           <XIcon size={20} weight="bold" aria-hidden="true" />
//           <span dir="auto">{tx({ ar: 'تخطّي', en: 'Skip' })}</span>
//         </button>
//         <button
//           type="button"
//           className={`deck-stub deck-stub-save${isSaved ? ' is-on' : ''}`}
//           onClick={() => current && toggleSave(current)}
//           disabled={!current || modalOpen}
//           aria-pressed={isSaved}
//           aria-label={isSaved ? tx({ ar: 'محفوظة', en: 'Saved' }) : tx({ ar: 'حفظ', en: 'Save' })}
//           title={isSaved ? tx({ ar: 'محفوظة', en: 'Saved' }) : tx({ ar: 'حفظ', en: 'Save' })}
//         >
//           <BookmarkSimpleIcon size={22} weight={isSaved ? 'fill' : 'duotone'} aria-hidden="true" />
//           <span dir="auto">{isSaved ? tx({ ar: 'محفوظة', en: 'Saved' }) : tx({ ar: 'حفظ', en: 'Save' })}</span>
//         </button>
//         <button type="button" className="deck-stub deck-stub-help" onClick={() => cardRef.current?.swipe('pay')} disabled={done || !current || modalOpen}>
//           <span dir="auto">{tx({ ar: 'أرغب بالمساعدة', en: 'I’ll help' })}</span>
//           <HandHeartIcon size={22} aria-hidden="true" />
//         </button>
//       </div>

//       <p className="discover-swipe-hint">{tx({ ar: 'اسحب يميناً للمساعدة، ويساراً للتخطّي.', en: 'Swipe right to help, left to skip.' })}</p>
//       <div className="deck-footnote">
//         <button type="button" className="deck-undo" onClick={undo} disabled={!history.length || modalOpen}>
//           <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
//           {tx({ ar: 'تراجع', en: 'Undo' })}
//         </button>
//         <span className={`deck-count${dividerIndex > -1 && index >= dividerIndex ? ' is-low' : ''}`}>
//           <span className="num" dir="ltr">{Math.min(position, bills.length)} / {bills.length}</span>
//         </span>
//       </div>
//       <p className="sr-only" role="status">{announcement}</p>

//       <StoryPanel
//         bill={story}
//         onClose={() => setStory(null)}
//         onHelp={() => {
//           setStory(null);
//           cardRef.current?.swipe('pay');
//         }}
//       />
//       <ReportModal billId={reportId} onClose={() => setReportId(null)} />
//       <HelpSheet bill={help} onClose={() => setHelp(null)} />
//       <PhotoModal bill={photo} onClose={() => setPhoto(null)} />
//     </div>
//   );
// }

// function DividerCard({ count, onContinue }) {
//   const { tx } = useI18n();
//   return (
//     <article className="bill-card divider-card">
//       <span className="divider-card-icon"><StackIcon size={28} aria-hidden="true" /></span>
//       <h2>{tx({ ar: 'رأيت كل الفواتير ذات الأولوية', en: 'You’ve seen every priority bill' })}</h2>
//       <p>
//         {tx(
//           {
//             ar: 'الفواتير المتبقية ({count}) وصلتنا بلاغات بأنها سُدّدت أو أن معلوماتها غير صحيحة. البلاغات لم يُتحقق منها بعد، لذا تأكد من المبلغ لدى الجهة قبل الدفع.',
//             en: 'The remaining {count} bills were reported as paid or inaccurate. Reports aren’t verified yet, so check the amount with the biller before paying.',
//           },
//           { count },
//         )}
//       </p>
//       {onContinue && (
//         <button type="button" className="button-secondary" onPointerDown={(event) => event.stopPropagation()} onClick={onContinue}>
//           {tx({ ar: 'متابعة', en: 'Continue' })}
//         </button>
//       )}
//     </article>
//   );
// }
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  BookmarkSimpleIcon,
  HandHeartIcon,
  StackIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Link } from "react-router-dom";
import { useToast } from "../../../components/ui/Toast.jsx";
import { data, device, useSavedBills } from "../../../data/index.js";
import { useI18n } from "../../../i18n/I18nProvider.jsx";
import HelpSheet from "../../bills/components/HelpSheet.jsx";
import PhotoModal from "../../bills/components/PhotoModal.jsx";
import ReportModal from "../../bills/components/ReportModal.jsx";
import StoryPanel from "../../bills/components/StoryPanel.jsx";
import DiscoverBillCard from "./DiscoverBillCard.jsx";
import SwipeCard from "./SwipeCard.jsx";

// The Discover deck. Bills with "paid" or "false" reports come last, after a divider card that says why.
// Right swipe (or →) opens the payment steps; left (or ←) skips. Enter reads the story, S saves,
// Backspace undoes. Key the component by the active filters so the order is rebuilt when they change.
export default function SwipeDeck({ bills, onState, onClearFilters }) {
  const { tx } = useI18n();
  const notify = useToast();
  const saved = useSavedBills();
  const items = useMemo(() => {
    const normal = bills
      .filter((bill) => !bill.low_priority)
      .map((bill) => ({ kind: "bill", id: bill.id, bill }));
    const low = bills
      .filter((bill) => bill.low_priority)
      .map((bill) => ({ kind: "bill", id: bill.id, bill }));
    return [
      ...normal,
      ...(low.length
        ? [{ kind: "divider", id: "divider", count: low.length }]
        : []),
      ...low,
    ];
  }, [bills]);

  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState([]);
  const [enterFrom, setEnterFrom] = useState(null);
  const [story, setStory] = useState(null);
  const [reportId, setReportId] = useState(null);
  const [help, setHelp] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const cardRef = useRef(null);
  const progress = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const backScale = useTransform(progress, [0, 1], [0.96, 0.99]);
  const backY = useTransform(progress, [0, 1], [12, 4]);
  const farScale = useTransform(progress, [0, 1], [0.92, 0.96]);
  const farY = useTransform(progress, [0, 1], [22, 12]);

  const top = items[index];
  const current = top?.kind === "bill" ? top.bill : null;
  const done = index >= items.length;
  const modalOpen = Boolean(story || reportId || help || photo);
  const dividerIndex = items.findIndex((item) => item.kind === "divider");
  const position = Math.min(
    index + 1 - (dividerIndex > -1 && index > dividerIndex ? 1 : 0),
    bills.length,
  );
  const isSaved = Boolean(current && saved.includes(current.id));
  const hasProof = Boolean(
    current &&
    (current.image_url ||
      current.proof_url ||
      current.proof_path ||
      current.image_kind === "pdf" ||
      current.proof_kind === "pdf"),
  );
  useEffect(() => {
    onState?.({
      position,
      total: bills.length,
      inLowGroup: dividerIndex > -1 && index >= dividerIndex,
      done,
    });
  }, [index, bills.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function advance(direction) {
    const item = items[index];
    setHistory((list) => [...list, { index, direction }]);
    setEnterFrom(null);
    setStory(null);
    setIndex((value) => value + 1);
    if (item?.kind !== "bill") return;
    data.swipes.record(item.bill.id, direction);
    if (direction === "pay") {
      setHelp(item.bill);
      setAnnouncement(
        tx({
          ar: "اخترت المساعدة. هذه خطوات التسديد.",
          en: "You chose to help. Here’s how to pay.",
        }),
      );
    } else {
      setAnnouncement(
        tx({ ar: "تم التخطي. الفاتورة التالية.", en: "Skipped. Next bill." }),
      );
    }
  }

  function undo() {
    if (!history.length) return;
    const last = history[history.length - 1];
    setHistory((list) => list.slice(0, -1));
    setEnterFrom(last.direction);
    setStory(null);
    setIndex(last.index);
    setAnnouncement(
      tx({
        ar: "رجعت إلى الفاتورة السابقة.",
        en: "Back to the previous bill.",
      }),
    );
  }

  function toggleSave(bill) {
    notify(
      device.toggleSaved(bill.id)
        ? tx({ ar: "حُفظت الفاتورة في المحفوظات", en: "Saved" })
        : tx({ ar: "أُزيلت من المحفوظات", en: "Removed from saved" }),
    );
  }

  function restart() {
    setIndex(0);
    setHistory([]);
    setEnterFrom(null);
    setStory(null);
  }

  useEffect(() => {
    const onKey = (event) => {
      if (
        modalOpen ||
        event.target.closest?.("input, textarea, select, [role=dialog]")
      )
        return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        cardRef.current?.swipe("pay");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        cardRef.current?.swipe("pass");
      } else if (
        event.key === "Enter" &&
        current?.story &&
        !event.target.closest?.("button, a")
      ) {
        setStory(current);
      } else if (
        (event.key === "s" || event.key === "S" || event.key === "س") &&
        current
      ) {
        toggleSave(current);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const renderItem = (item) =>
    item.kind === "divider" ? (
      <DividerCard
        count={item.count}
        onContinue={() => cardRef.current?.swipe("pass")}
      />
    ) : (
      <DiscoverBillCard
        bill={item.bill}
        onReport={() => setReportId(item.bill.id)}
        onZoom={() => setPhoto(item.bill)}
        onReadStory={() => setStory(item.bill)}
      />
    );

  return (
    <div
      className={`deck${current && (current.image_url || current.image_kind === "pdf") ? " deck-with-proof" : ""}`}
    >
      <div className="deck-stage">
        {items.length === 0 ? (
          <div className="deck-state">
            <h2>{tx({ ar: "لا توجد فواتير مطابقة", en: "No bills match" })}</h2>
            <p>
              {tx({
                ar: "جرّب تصنيفاً أو نطاق مبلغ مختلفاً.",
                en: "Try another category or amount range.",
              })}
            </p>
            {onClearFilters && (
              <button
                type="button"
                className="button-secondary"
                onClick={onClearFilters}
              >
                {tx({ ar: "إظهار كل الفواتير", en: "Show all bills" })}
              </button>
            )}
          </div>
        ) : done ? (
          <div className="deck-state">
            <h2>
              {tx({
                ar: "وصلت إلى آخر الفواتير",
                en: "You’ve seen every bill",
              })}
            </h2>
            <p>
              {tx({
                ar: "شكراً لوقتك. ارجع إلى ما حفظته، أو ابدأ الجولة من جديد.",
                en: "Thanks for your time. Go back to what you saved, or start again.",
              })}
            </p>
            <div className="deck-state-actions">
              <button
                type="button"
                className="button-primary"
                onClick={restart}
              >
                <ArrowClockwiseIcon size={18} aria-hidden="true" />{" "}
                {tx({ ar: "ابدأ من جديد", en: "Start again" })}
              </button>
              <Link to="/saved" className="button-secondary">
                {tx({ ar: "المحفوظات", en: "Saved" })} ({saved.length})
              </Link>
            </div>
          </div>
        ) : (
          <div className="deck-stack">
            {items[index + 2] && (
              <motion.div
                className="discover-stack-back is-far"
                aria-hidden="true"
                style={reduceMotion ? undefined : { scale: farScale, y: farY }}
              />
            )}
            {items[index + 1] && (
              <motion.div
                className="discover-stack-back"
                aria-hidden="true"
                style={
                  reduceMotion ? undefined : { scale: backScale, y: backY }
                }
              />
            )}
            <SwipeCard
              ref={cardRef}
              key={`${top.id}-${index}`}
              threshold={120}
              enterFrom={enterFrom}
              stamp={top.kind === "bill"}
              interactive={!modalOpen}
              feedback="discover"
              progress={progress}
              onSwipe={advance}
            >
              {renderItem(top)}
            </SwipeCard>
          </div>
        )}
      </div>

      <div
        className="deck-ticket"
        dir="ltr"
        role="group"
        aria-label={tx({ ar: "إجراءات الفاتورة", en: "Bill actions" })}
      >
        <button
          type="button"
          className="deck-stub deck-stub-skip"
          onClick={() => cardRef.current?.swipe("pass")}
          disabled={done || modalOpen}
        >
          <XIcon size={20} weight="bold" aria-hidden="true" />
          <span dir="auto">{tx({ ar: "تخطّي", en: "Skip" })}</span>
        </button>
        <button
          type="button"
          className={`deck-stub deck-stub-save${isSaved ? " is-on" : ""}`}
          onClick={() => current && toggleSave(current)}
          disabled={!current || modalOpen}
          aria-pressed={isSaved}
          aria-label={
            isSaved
              ? tx({ ar: "محفوظة", en: "Saved" })
              : tx({ ar: "حفظ", en: "Save" })
          }
          title={
            isSaved
              ? tx({ ar: "محفوظة", en: "Saved" })
              : tx({ ar: "حفظ", en: "Save" })
          }
        >
          <BookmarkSimpleIcon
            size={22}
            weight={isSaved ? "fill" : "duotone"}
            aria-hidden="true"
          />
          <span dir="auto">
            {isSaved
              ? tx({ ar: "محفوظة", en: "Saved" })
              : tx({ ar: "حفظ", en: "Save" })}
          </span>
        </button>
        <button
          type="button"
          className="deck-stub deck-stub-help"
          onClick={() => cardRef.current?.swipe("pay")}
          disabled={done || !current || modalOpen}
        >
          <span dir="auto">
            {tx({ ar: "أرغب بالمساعدة", en: "I’ll help" })}
          </span>
          <HandHeartIcon size={22} aria-hidden="true" />
        </button>
      </div>

      <p className="discover-swipe-hint">
        {tx({
          ar: "اسحب يميناً للمساعدة، ويساراً للتخطّي.",
          en: "Swipe right to help, left to skip.",
        })}
      </p>
      <div className="deck-footnote">
        <button
          type="button"
          className="deck-undo"
          onClick={undo}
          disabled={!history.length || modalOpen}
        >
          <ArrowCounterClockwiseIcon size={16} aria-hidden="true" />
          {tx({ ar: "تراجع", en: "Undo" })}
        </button>
        <span
          className={`deck-count${dividerIndex > -1 && index >= dividerIndex ? " is-low" : ""}`}
        >
          <span className="num" dir="ltr">
            {Math.min(position, bills.length)} / {bills.length}
          </span>
        </span>
      </div>
      <p className="sr-only" role="status">
        {announcement}
      </p>

      <StoryPanel
        bill={story}
        onClose={() => setStory(null)}
        onHelp={() => {
          setStory(null);
          cardRef.current?.swipe("pay");
        }}
      />
      <ReportModal billId={reportId} onClose={() => setReportId(null)} />
      <HelpSheet bill={help} onClose={() => setHelp(null)} />
      <PhotoModal bill={photo} onClose={() => setPhoto(null)} />
    </div>
  );
}

function DividerCard({ count, onContinue }) {
  const { tx } = useI18n();
  return (
    <article className="bill-card divider-card">
      <span className="divider-card-icon">
        <StackIcon size={28} aria-hidden="true" />
      </span>
      <h2>
        {tx({
          ar: "رأيت كل الفواتير ذات الأولوية",
          en: "You’ve seen every priority bill",
        })}
      </h2>
      <p>
        {tx(
          {
            ar: "الفواتير المتبقية ({count}) وصلتنا بلاغات بأنها سُدّدت أو أن معلوماتها غير صحيحة. البلاغات لم يُتحقق منها بعد، لذا تأكد من المبلغ لدى الجهة قبل الدفع.",
            en: "The remaining {count} bills were reported as paid or inaccurate. Reports aren’t verified yet, so check the amount with the biller before paying.",
          },
          { count },
        )}
      </p>
      {onContinue && (
        <button
          type="button"
          className="button-secondary"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={onContinue}
        >
          {tx({ ar: "متابعة", en: "Continue" })}
        </button>
      )}
    </article>
  );
}
