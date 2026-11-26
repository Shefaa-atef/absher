import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react';
import { useI18n } from '../../../i18n/I18nProvider.jsx';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The home showcase uses stamps; discovery uses directional feedback and a shared stack progress value.
export default function SwipeCard({ ref, children, onSwipe, threshold = 110, enterFrom = null, stamp = true, interactive = true, className = '', feedback = 'stamp', progress }) {
  const { tx } = useI18n();
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-360, 0, 360], [-7, 0, 7]);
  const helpHint = useTransform(x, [24, threshold], [0, 1]);
  const passHint = useTransform(x, [-threshold, -24], [1, 0]);
  const [committed, setCommitted] = useState(null);
  const busy = useRef(false);

  useMotionValueEvent(x, 'change', (value) => progress?.set(Math.min(Math.abs(value) / threshold, 1)));
  useEffect(() => () => progress?.set(0), [progress]);

  // Coming back after "undo": slide in from the side it left.
  useEffect(() => {
    if (!enterFrom || reduceMotion) return;
    x.set(enterFrom === 'pay' ? 560 : -560);
    animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function commit(direction, auto = false, velocity = 0) {
    if (busy.current) return;
    busy.current = true;
    setCommitted(direction);
    if (reduceMotion) {
      await wait(direction === 'pay' && stamp && feedback === 'stamp' ? 450 : 0);
    } else {
      if (direction === 'pay' && stamp && feedback === 'stamp') await wait(430);
      await animate(x, direction === 'pay' ? 760 : -760, feedback === 'discover'
        ? { type: 'spring', stiffness: 260, damping: 30, velocity }
        : { duration: 0.36, ease: [0.55, 0, 0.9, 0.45] });
    }
    onSwipe(direction, { auto });
  }

  async function demo(direction) {
    if (busy.current) return;
    await animate(x, direction === 'pay' ? threshold * 0.9 : -threshold * 0.9, { duration: 0.75, ease: [0.3, 0.05, 0.25, 1] });
    await wait(260);
    commit(direction, true);
  }

  useImperativeHandle(ref, () => ({ swipe: commit, demo }));

  return (
    <motion.div
      className={`swipe-card${committed ? ' is-committed' : ''}${enterFrom ? '' : ' is-rising'} ${className}`}
      style={{ x, rotate: reduceMotion ? 0 : rotate }}
      drag={committed || !interactive ? false : 'x'}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (info.offset.x > threshold || info.velocity.x > 750) commit('pay', false, info.velocity.x);
        else if (info.offset.x < -threshold || info.velocity.x < -750) commit('pass', false, info.velocity.x);
        else animate(x, 0, { type: 'spring', stiffness: 420, damping: 32 });
      }}
    >
      {children}
      {feedback === 'discover' && stamp && (
        <>
          <motion.span className="discover-swipe-feedback is-help" aria-hidden="true" style={{ opacity: committed === 'pay' ? 1 : helpHint }}>
            {tx({ ar: 'أرغب بالمساعدة', en: 'I’ll help' })}
          </motion.span>
          <motion.span className="discover-swipe-feedback is-skip" aria-hidden="true" style={{ opacity: committed === 'pass' ? 1 : passHint }}>
            {tx({ ar: 'تخطّي', en: 'Skip' })}
          </motion.span>
        </>
      )}
      {feedback === 'stamp' && stamp && (
        <>
          <motion.span
            className="swipe-stamp"
            aria-hidden="true"
            style={{ opacity: committed === 'pay' ? 1 : helpHint }}
            initial={false}
            animate={committed === 'pay' && !reduceMotion ? { scale: [2.1, 0.92, 1], rotate: -11 } : { scale: 1.06, rotate: -7 }}
            transition={committed === 'pay' ? { duration: 0.34, times: [0, 0.7, 1], ease: 'easeIn' } : { duration: 0.2 }}
          >
            <span>{tx({ ar: 'أبشر', en: 'Absher' })}</span>
          </motion.span>
          <motion.span className="swipe-pass-mark" aria-hidden="true" style={{ opacity: committed === 'pass' ? 1 : passHint }}>
            {tx({ ar: 'تخطّي', en: 'Skip' })}
          </motion.span>
        </>
      )}
    </motion.div>
  );
}
