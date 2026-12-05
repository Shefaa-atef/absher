// import { BookOpenTextIcon, CornersOutIcon, FlagIcon, WarningIcon } from '@phosphor-icons/react';
// import { useI18n } from '../../../i18n/I18nProvider.jsx';
// import { CURRENCY } from '../../../i18n/terms.js';
// import { formatAmount } from '../../../utils/format.js';
// import { getCategory } from '../../bills/categories.js';
// import BillImage from '../../bills/components/BillImage.jsx';

// export default function DiscoverBillCard({ bill, onReport, onZoom, onReadStory }) {
//   const { tx } = useI18n();
//   const category = getCategory(bill.category);
//   const CategoryIcon = category.icon;
//   const stopDrag = (event) => event.stopPropagation();
//   const hasProof = Boolean(bill.image_url || bill.image_kind === 'pdf');
//   const proof = bill.image_kind === 'pdf' && bill.image_url ? (
//     <a className="discover-bill-proof" href={bill.image_url} target="_blank" rel="noreferrer" onPointerDown={stopDrag} aria-label={tx({ ar: 'افتح ملف الفاتورة', en: 'Open bill file' })}>
//       <BillImage bill={bill} /><CornersOutIcon size={15} aria-hidden="true" />
//     </a>
//   ) : bill.image_url ? (
//     <button type="button" className="discover-bill-proof" onPointerDown={stopDrag} onClick={onZoom} aria-label={tx({ ar: 'الصورة كاملة', en: 'Full photo' })}>
//       <BillImage bill={bill} /><CornersOutIcon size={15} aria-hidden="true" />
//     </button>
//   ) : hasProof ? (
//     <div className="discover-bill-proof"><BillImage bill={bill} /></div>
//   ) : null;

//   return (
//     <article className={`discover-bill${hasProof ? ' has-proof' : ''}`}>
//       {hasProof && <div className="discover-bill-photo">{proof}</div>}
//       <div className="discover-bill-content">
//         <header className="discover-bill-head">
//           <span className="discover-bill-category"><CategoryIcon size={18} aria-hidden="true" />{tx(category.label)}</span>
//           <button type="button" className="discover-report" onPointerDown={stopDrag} onClick={onReport} aria-label={tx({ ar: 'إبلاغ عن الفاتورة', en: 'Report this bill' })} title={tx({ ar: 'إبلاغ', en: 'Report' })}>
//             <FlagIcon size={18} aria-hidden="true" />
//           </button>
//         </header>

//         <h2 className="discover-bill-bio" dir="auto">{bill.bio}</h2>
//         {bill.low_priority && (
//           <p className="discover-bill-warning">
//             <WarningIcon size={17} aria-hidden="true" />
//             {tx({ ar: 'وصلنا بلاغ بأنها سُدّدت أو أن معلوماتها غير دقيقة. تأكد من المبلغ لدى الجهة قبل الدفع.', en: 'Someone reported this as paid or inaccurate. Check the amount with the biller before paying.' })}
//           </p>
//         )}
//         <div className="discover-bill-amount">
//           <span>{tx({ ar: 'المبلغ المطلوب', en: 'Amount due' })}</span>
//           <strong><bdi>{formatAmount(bill.amount_cents)}</bdi> <small>{tx(CURRENCY)}</small></strong>
//         </div>

//         <dl className="discover-bill-facts">
//           <div><dt>{tx({ ar: 'الجهة المصدرة', en: 'Biller' })}</dt><dd dir="auto">{bill.biller_name}</dd></div>
//           {bill.due_date && <div><dt>{tx({ ar: 'آخر موعد للسداد', en: 'Due by' })}</dt><dd><time dateTime={bill.due_date} dir="ltr">{bill.due_date}</time></dd></div>}
//         </dl>

//         {(bill.story || hasProof) && <div className="discover-bill-bottom">
//           {bill.story && (
//             <div className="discover-bill-story">
//               <button type="button" aria-haspopup="dialog" onPointerDown={stopDrag} onClick={onReadStory}>
//                 <BookOpenTextIcon size={18} aria-hidden="true" />
//                 {tx({ ar: 'اقرأ القصة', en: 'Read the story' })}
//               </button>
//             </div>
//           )}
//         </div>}
//       </div>
//     </article>
//   );
// }
import { useEffect, useMemo, useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nProvider.jsx";
import { BILL_CATEGORIES } from "../features/bills/categories.js";
import { useFeed } from "../features/bills/useFeed.js";
import { appConfig } from "../config/app.config.js";
import { supabase } from "../lib/supabase.js"; // تأكد من مسار عميل supabase لديك
import electricityPhoto from "../assets/demo-bills/electric.webp";
import waterPhoto from "../assets/demo-bills/water.webp";
import SwipeDeck from "../features/swipe/components/SwipeDeck.jsx";

const demoPhotos = {
  b1: {
    url: electricityPhoto,
    source:
      "https://jornews.com/assets/2024-12-17/images/10_news_1734416489.jpg",
  },
  b2: { url: waterPhoto, source: "https://factjo.com/news/6756" },
};

const amounts = [
  {
    id: "all",
    label: { ar: "كل المبالغ", en: "Any amount" },
    test: () => true,
  },
  {
    id: "lt50",
    label: { ar: "أقل من 50 د.أ", en: "Under 50 JOD" },
    test: (bill) => bill.amount_cents < 5000,
  },
  {
    id: "50-150",
    label: { ar: "50 – 150 د.أ", en: "50 – 150 JOD" },
    test: (bill) => bill.amount_cents >= 5000 && bill.amount_cents <= 15000,
  },
  {
    id: "gt150",
    label: { ar: "أكثر من 150 د.أ", en: "Over 150 JOD" },
    test: (bill) => bill.amount_cents > 15000,
  },
];

export default function DiscoverPage() {
  const { tx } = useI18n();
  const { bills, loading, error, reload } = useFeed();
  const [category, setCategory] = useState("all");
  const [amount, setAmount] = useState("all");
  const [signedUrls, setSignedUrls] = useState({});

  useEffect(() => {
    let active = true;
    const paths = bills
      .filter((b) => !b.image_url && b.proof_path && !signedUrls[b.proof_path])
      .map((b) => b.proof_path);

    if (!paths.length || !supabase?.storage) return;

    Promise.all(
      paths.map(async (path) => {
        const { data } = await supabase.storage
          .from("bill-proofs")
          .createSignedUrl(path, 60 * 30);
        return [path, data?.signedUrl ?? null];
      }),
    ).then((pairs) => {
      if (!active) return;
      setSignedUrls((prev) => {
        const next = { ...prev };
        for (const [path, url] of pairs) {
          if (url) next[path] = url;
        }
        return next;
      });
    });

    return () => {
      active = false;
    };
  }, [bills, signedUrls]);

  const matches = useMemo(() => {
    const amountTest =
      amounts.find((option) => option.id === amount)?.test ?? amounts[0].test;
    return bills
      .filter(
        (bill) =>
          (category === "all" || bill.category === category) &&
          amountTest(bill),
      )
      .map((bill) => {
        const example = appConfig.dataSource === "local" && demoPhotos[bill.id];
        if (example && !bill.image_url && !bill.image_kind) {
          return {
            ...bill,
            image_url: example.url,
            image_kind: "image",
            examplePhotoSource: example.source,
          };
        }
        const resolvedUrl =
          bill.image_url ||
          (bill.proof_path ? signedUrls[bill.proof_path] : null);
        const resolvedKind =
          bill.image_kind ||
          (bill.proof_kind === "pdf" ||
          String(bill.proof_path || "")
            .toLowerCase()
            .endsWith(".pdf")
            ? "pdf"
            : resolvedUrl
              ? "image"
              : null);

        return resolvedUrl
          ? {
              ...bill,
              image_url: resolvedUrl,
              proof_url: resolvedUrl,
              image_kind: resolvedKind,
            }
          : bill;
      });
  }, [bills, category, amount, signedUrls]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        BILL_CATEGORIES.map((item) => [
          item.id,
          bills.filter((bill) => bill.category === item.id).length,
        ]),
      ),
    [bills],
  );
  const clearFilters = () => {
    setCategory("all");
    setAmount("all");
  };

  return (
    <div className="discover">
      <header className="discover-toolbar">
        <div className="discover-heading">
          <h1 className="discover-title">
            {tx({
              ar: "كن سبباً في تفريج كربة.",
              en: "Be the reason someone finds relief.",
            })}
          </h1>
          <div className="discover-support">
            <p>
              {tx({
                ar: "تصفّح الفواتير، واختر كيف تساعد.",
                en: "Explore bills and choose how to help.",
              })}
            </p>
            <Link
              className="discover-how"
              to="/how"
              aria-label={tx({ ar: "كيف يعمل أبشر", en: "How Absher works" })}
            >
              <span aria-hidden="true">?</span>
              <span className="discover-how-tooltip" aria-hidden="true">
                {tx({ ar: "كيف يعمل أبشر", en: "How Absher works" })}
              </span>
            </Link>
          </div>
        </div>
        <div className="discover-filters">
          <label className="select">
            <span className="sr-only">
              {tx({ ar: "التصنيف", en: "Category" })}
            </span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">
                {tx({ ar: "كل التصنيفات", en: "All categories" })} (
                {bills.length})
              </option>
              {BILL_CATEGORIES.filter((item) => counts[item.id] > 0).map(
                (item) => (
                  <option key={item.id} value={item.id}>
                    {tx(item.label)} ({counts[item.id]})
                  </option>
                ),
              )}
            </select>
            <CaretDownIcon size={14} weight="bold" aria-hidden="true" />
          </label>
          <label className="select">
            <span className="sr-only">
              {tx({ ar: "المبلغ", en: "Amount" })}
            </span>
            <select
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            >
              {amounts.map((option) => (
                <option key={option.id} value={option.id}>
                  {tx(option.label)}
                </option>
              ))}
            </select>
            <CaretDownIcon size={14} weight="bold" aria-hidden="true" />
          </label>
        </div>
      </header>

      <section
        className="discover-stage"
        aria-label={tx({ ar: "الفواتير", en: "Bills" })}
      >
        {loading ? (
          <div className="deck-state" aria-busy="true">
            <span className="loading-mark" />
            <p>{tx({ ar: "جارٍ تحميل الفواتير…", en: "Loading bills…" })}</p>
          </div>
        ) : error ? (
          <div className="deck-state" role="alert">
            <h2>
              {tx({ ar: "تعذّر تحميل الفواتير", en: "Couldn’t load bills" })}
            </h2>
            <p>
              {tx({
                ar: "تحقق من اتصالك ثم حاول مرة أخرى.",
                en: "Check your connection and try again.",
              })}
            </p>
            <button type="button" className="button-secondary" onClick={reload}>
              {tx({ ar: "حاول مجدداً", en: "Try again" })}
            </button>
          </div>
        ) : (
          <SwipeDeck
            key={`${category}|${amount}`}
            bills={matches}
            onClearFilters={clearFilters}
          />
        )}
      </section>
    </div>
  );
}
