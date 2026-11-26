import { useMemo, useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { BILL_CATEGORIES } from '../features/bills/categories.js';
import { useFeed } from '../features/bills/useFeed.js';
import { appConfig } from '../config/app.config.js';
import electricityPhoto from '../assets/demo-bills/electric.webp';
import waterPhoto from '../assets/demo-bills/water.webp';
import SwipeDeck from '../features/swipe/components/SwipeDeck.jsx';

const demoPhotos = {
  b1: { url: electricityPhoto, source: 'https://jornews.com/assets/2024-12-17/images/10_news_1734416489.jpg' },
  b2: { url: waterPhoto, source: 'https://factjo.com/news/6756' },
};

const amounts = [
  { id: 'all', label: { ar: 'كل المبالغ', en: 'Any amount' }, test: () => true },
  { id: 'lt50', label: { ar: 'أقل من 50 د.أ', en: 'Under 50 JOD' }, test: (bill) => bill.amount_cents < 5000 },
  { id: '50-150', label: { ar: '50 – 150 د.أ', en: '50 – 150 JOD' }, test: (bill) => bill.amount_cents >= 5000 && bill.amount_cents <= 15000 },
  { id: 'gt150', label: { ar: 'أكثر من 150 د.أ', en: 'Over 150 JOD' }, test: (bill) => bill.amount_cents > 15000 },
];

export default function DiscoverPage() {
  const { tx } = useI18n();
  const { bills, loading, error, reload } = useFeed();
  const [category, setCategory] = useState('all');
  const [amount, setAmount] = useState('all');

  const matches = useMemo(() => {
    const amountTest = amounts.find((option) => option.id === amount)?.test ?? amounts[0].test;
    return bills
      .filter((bill) => (category === 'all' || bill.category === category) && amountTest(bill))
      .map((bill) => {
        const example = appConfig.dataSource === 'local' && demoPhotos[bill.id];
        return example && !bill.image_url && !bill.image_kind
          ? { ...bill, image_url: example.url, image_kind: 'image', examplePhotoSource: example.source }
          : bill;
      });
  }, [bills, category, amount]);
  const counts = useMemo(
    () => Object.fromEntries(BILL_CATEGORIES.map((item) => [item.id, bills.filter((bill) => bill.category === item.id).length])),
    [bills],
  );
  const clearFilters = () => {
    setCategory('all');
    setAmount('all');
  };

  return (
    <div className="discover">
      <header className="discover-toolbar">
        <div className="discover-heading">
          <h1 className="discover-title">{tx({ ar: 'كن سبباً في تفريج كربة.', en: 'Be the reason someone finds relief.' })}</h1>
          <div className="discover-support">
            <p>{tx({ ar: 'تصفّح الفواتير، واختر كيف تساعد.', en: 'Explore bills and choose how to help.' })}</p>
            <Link className="discover-how" to="/how" aria-label={tx({ ar: 'كيف يعمل أبشر', en: 'How Absher works' })}>
              <span aria-hidden="true">?</span>
              <span className="discover-how-tooltip" aria-hidden="true">{tx({ ar: 'كيف يعمل أبشر', en: 'How Absher works' })}</span>
            </Link>
          </div>
        </div>
        <div className="discover-filters">
          <label className="select">
            <span className="sr-only">{tx({ ar: 'التصنيف', en: 'Category' })}</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">{tx({ ar: 'كل التصنيفات', en: 'All categories' })} ({bills.length})</option>
              {BILL_CATEGORIES.filter((item) => counts[item.id] > 0).map((item) => (
                <option key={item.id} value={item.id}>{tx(item.label)} ({counts[item.id]})</option>
              ))}
            </select>
            <CaretDownIcon size={14} weight="bold" aria-hidden="true" />
          </label>
          <label className="select">
            <span className="sr-only">{tx({ ar: 'المبلغ', en: 'Amount' })}</span>
            <select value={amount} onChange={(event) => setAmount(event.target.value)}>
              {amounts.map((option) => <option key={option.id} value={option.id}>{tx(option.label)}</option>)}
            </select>
            <CaretDownIcon size={14} weight="bold" aria-hidden="true" />
          </label>
        </div>
      </header>

      <section className="discover-stage" aria-label={tx({ ar: 'الفواتير', en: 'Bills' })}>
        {loading ? (
          <div className="deck-state" aria-busy="true"><span className="loading-mark" /><p>{tx({ ar: 'جارٍ تحميل الفواتير…', en: 'Loading bills…' })}</p></div>
        ) : error ? (
          <div className="deck-state" role="alert">
            <h2>{tx({ ar: 'تعذّر تحميل الفواتير', en: 'Couldn’t load bills' })}</h2>
            <p>{tx({ ar: 'تحقق من اتصالك ثم حاول مرة أخرى.', en: 'Check your connection and try again.' })}</p>
            <button type="button" className="button-secondary" onClick={reload}>{tx({ ar: 'حاول مجدداً', en: 'Try again' })}</button>
          </div>
        ) : (
          <SwipeDeck key={`${category}|${amount}`} bills={matches} onClearFilters={clearFilters} />
        )}
      </section>

    </div>
  );
}
