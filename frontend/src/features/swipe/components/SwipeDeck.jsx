import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  Flame,
  GraduationCap,
  HeartPulse,
  House,
  Keyboard,
  LayoutGrid,
  Phone,
  ShieldCheck,
  Wifi,
  Zap,
} from 'lucide-react';
import BillCard from '../../bills/components/BillCard.jsx';
import { useSwipeDeck } from '../hooks/useSwipeDeck.js';

const categories = [
  { id: 'electricity', label: 'كهرباء', icon: Zap },
  { id: 'water', label: 'مياه', icon: Droplets },
  { id: 'gas', label: 'غاز', icon: Flame },
  { id: 'internet', label: 'إنترنت', icon: Wifi },
  { id: 'phone', label: 'اتصالات', icon: Phone },
  { id: 'rent', label: 'إيجار', icon: House },
  { id: 'medical', label: 'علاج', icon: HeartPulse },
  { id: 'education', label: 'تعليم', icon: GraduationCap },
  { id: 'other', label: 'أخرى', icon: LayoutGrid },
];

const amounts = [
  { id: 'all', label: 'كل المبالغ', test: () => true },
  { id: 'lt50', label: 'أقل من 50 د.أ', test: (bill) => bill.amount_cents < 5000 },
  { id: '50-150', label: '50 – 150 د.أ', test: (bill) => bill.amount_cents >= 5000 && bill.amount_cents <= 15000 },
  { id: 'gt150', label: 'أكثر من 150 د.أ', test: (bill) => bill.amount_cents > 15000 },
];

export default function SwipeDeck() {
  const { cards, loading, error, swipeCard, reload } = useSwipeDeck();
  const [category, setCategory] = useState('all');
  const [amount, setAmount] = useState('all');
  const matches = useMemo(() => {
    const amountTest = amounts.find((option) => option.id === amount)?.test ?? amounts[0].test;
    return cards.filter((bill) => (category === 'all' || bill.category === category) && amountTest(bill));
  }, [cards, category, amount]);
  const current = matches[0];
  const counts = useMemo(
    () => Object.fromEntries(categories.map((item) => [item.id, cards.filter((bill) => bill.category === item.id).length])),
    [cards],
  );
  const clearFilters = () => {
    setCategory('all');
    setAmount('all');
  };

  useEffect(() => {
    const onKey = (event) => {
      if (!current || event.target.closest('input, textarea, select, [role=dialog]')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        swipeCard(current.id, 'pay');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        swipeCard(current.id, 'pass');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current?.id, swipeCard]);

  const swipe = (direction) => current && swipeCard(current.id, direction);
  const progress = cards.length ? ((cards.length - matches.length + 1) / cards.length) * 100 : 0;

  return (
    <div className="discover-shell">
      <aside className="discover-filter-rail" aria-label="تصفية الفواتير">
        <div className="filter-group">
          <h2>التصنيف</h2>
          <div className="filter-list">
            <RailItem active={category === 'all'} label="كل الفواتير" icon={LayoutGrid} onClick={() => setCategory('all')} />
            {categories.filter((item) => counts[item.id] > 0).map((item) => (
              <RailItem
                key={item.id}
                active={category === item.id}
                label={item.label}
                count={counts[item.id]}
                icon={item.icon}
                onClick={() => setCategory(item.id)}
              />
            ))}
          </div>
        </div>
        <div className="filter-group">
          <h2>المبلغ</h2>
          <div className="filter-list">
            {amounts.map((option) => (
              <RailItem key={option.id} active={amount === option.id} label={option.label} onClick={() => setAmount(option.id)} />
            ))}
          </div>
        </div>
      </aside>

      <section className="discover-center" aria-label="اكتشف الفواتير">
        <div className="discover-mobile-filters">
          <div className="filter-chips">
            <Chip active={category === 'all'} onClick={() => setCategory('all')}>الكل</Chip>
            {categories.filter((item) => counts[item.id] > 0).map((item) => (
              <Chip key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>
                <item.icon size={14} aria-hidden="true" /> {item.label}
              </Chip>
            ))}
          </div>
          <div className="filter-chips amount-chips">
            {amounts.slice(1).map((option) => (
              <Chip key={option.id} active={amount === option.id} onClick={() => setAmount(amount === option.id ? 'all' : option.id)}>
                {option.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="discover-deck-area">
          {loading ? (
            <div className="discover-loading panel" aria-busy="true"><span className="loading-mark" /><p>جارٍ تحميل الفواتير...</p></div>
          ) : error ? (
            <div className="empty-state panel" role="alert">
              <h2>تعذّر تحميل الفواتير</h2>
              <p>{error.message || 'تحقق من اتصالك ثم حاول مرة أخرى.'}</p>
              <button type="button" className="button-secondary" onClick={reload}>حاول مجدداً</button>
            </div>
          ) : current ? (
            <div className="discover-card-stack">
              <span className="deck-shadow deck-shadow-back" />
              <span className="deck-shadow deck-shadow-front" />
              <motion.div
                className="discover-swipe-card"
                key={current.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.9}
                dragMomentum={false}
                onDragEnd={(_, info) => {
                  if (info.offset.x > 120 || info.velocity.x > 800) swipe('pay');
                  else if (info.offset.x < -120 || info.velocity.x < -800) swipe('pass');
                }}
              >
                <BillCard bill={current} />
              </motion.div>
            </div>
          ) : (
            <div className="empty-state panel">
              <span className="empty-icon"><ShieldCheck size={23} aria-hidden="true" /></span>
              <h2>{cards.length ? 'لا توجد فواتير مطابقة' : 'وصلت إلى آخر الفواتير'}</h2>
              <p>{cards.length ? 'جرّب تصنيفاً أو نطاق مبلغ مختلفاً.' : 'شكراً لوقتك. عد لاحقاً لاكتشاف فواتير جديدة.'}</p>
              {cards.length > 0 ? (
                <button type="button" className="button-secondary" onClick={clearFilters}>إظهار كل الفواتير</button>
              ) : (
                <button type="button" className="button-secondary" onClick={reload}>تحديث القائمة</button>
              )}
            </div>
          )}
        </div>

        <div className="discover-actions" dir="ltr">
          <button type="button" className="deck-round-button deck-pass" onClick={() => swipe('pass')} disabled={!current} aria-label="تخطّي">
            <ArrowLeft size={23} aria-hidden="true" />
          </button>
          <button type="button" className="deck-round-button deck-help" onClick={() => swipe('pay')} disabled={!current} aria-label="أرغب بالمساعدة">
            <ArrowRight size={23} aria-hidden="true" />
          </button>
        </div>
      </section>

      <aside className="discover-context">
        <div className="panel context-card">
          <div className="context-progress-label">
            <span>فواتير ضمن التصفية</span>
            <span className="num" dir="ltr">{cards.length - matches.length + 1} / {cards.length || '—'}</span>
          </div>
          <div className="progress-track"><span style={{ width: `${cards.length ? Math.min(progress, 100) : 0}%` }} /></div>
          <p>تظهر الفواتير الأحدث أولاً. اختر ما يناسبك، وتحقق من بيانات الفاتورة قبل السداد.</p>
        </div>
        <div className="panel context-card">
          <h2><Keyboard size={17} aria-hidden="true" /> اختصارات</h2>
          <dl>
            <div><dt>أرغب بالمساعدة</dt><dd dir="ltr">→</dd></div>
            <div><dt>تخطّي</dt><dd dir="ltr">←</dd></div>
          </dl>
          <p>أو اسحب البطاقة يميناً أو يساراً.</p>
        </div>
        <p className="context-disclaimer"><ShieldCheck size={16} aria-hidden="true" /> أبشر لا يعالج المدفوعات. السداد مباشرة لدى الجهة المصدرة.</p>
      </aside>
    </div>
  );
}

function RailItem({ active, label, icon: Icon, count, onClick }) {
  return (
    <button type="button" className={`rail-item${active ? ' is-active' : ''}`} onClick={onClick}>
      {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden="true" />}
      <span>{label}</span>
      {count !== undefined && <small className="num">{count}</small>}
    </button>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button type="button" className={`filter-chip${active ? ' is-active' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}
