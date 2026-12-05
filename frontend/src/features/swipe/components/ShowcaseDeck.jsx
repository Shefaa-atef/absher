import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { localizeSampleBill } from '../../../data/demoBillTranslations.js';
import { seedState } from '../../../data/seed.js';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import BillCard from '../../bills/components/BillCard.jsx';
import SwipeCard from './SwipeCard.jsx';

// Pattern the showcase plays: mostly "help" (the stamp), with a skip in between so both gestures show.
const SCRIPT = ['pay', 'pass', 'pay', 'pay', 'pass'];

// Use the original demo slips with dates fixed for the decorative deck.
const SAMPLE_BILLS = seedState(Date.UTC(2026, 11, 5)).bills
  .filter((bill) => bill.status === 'open')
  .slice(0, 8);

// Home page hero: drawn bill slips that swipe themselves. It's a demonstration, not a control:
// visitors can't drag, click or tab into it (the real deck, with photos, is on Discover).
// It pauses off screen and stays still with reduced motion.
export default function ShowcaseDeck() {
  const { lang } = useI18n();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(true);
  const cardRef = useRef(null);
  const rootRef = useRef(null);
  const at = (offset) => localizeSampleBill(SAMPLE_BILLS[(step + offset) % SAMPLE_BILLS.length], lang);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || !visible) return undefined;
    const timer = setTimeout(() => {
      if (!document.hidden) cardRef.current?.demo(SCRIPT[step % SCRIPT.length]);
    }, step === 0 ? 1900 : 1600);
    return () => clearTimeout(timer);
  }, [step, visible, reduceMotion]);

  return (
    <div ref={rootRef} className="showcase" aria-hidden="true" inert>
      <div className={`deck-stack deck-stack-print${step === 0 ? ' is-first' : ''}`}>
        <div className="deck-back deck-back-2"><BillCard showcase bill={at(2)} /></div>
        <div className="deck-back deck-back-1"><BillCard showcase bill={at(1)} /></div>
        <SwipeCard ref={cardRef} key={`${at(0).id}-${step}`} threshold={90} interactive={false} onSwipe={() => setStep((value) => value + 1)}>
          <BillCard showcase bill={at(0)} />
        </SwipeCard>
      </div>
    </div>
  );
}
