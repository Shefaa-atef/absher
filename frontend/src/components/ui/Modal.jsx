import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { XIcon } from '@phosphor-icons/react';
import { useI18n } from '../../i18n/I18nProvider.jsx';

// Accessible dialog: Escape closes, focus moves in and returns to the trigger, page scroll is locked.
// `variant="panel"` slides in from the side; the default is a centred sheet (bottom sheet on phones).
export default function Modal({ open, onClose, label, children, variant = 'sheet', className = '' }) {
  const { tx, isRtl } = useI18n();
  const offscreen = isRtl ? '-8%' : '8%'; // the panel sits at the inline end and slides in from outside
  const dialogRef = useRef(null);
  const returnFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    returnFocus.current = document.activeElement;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => dialogRef.current?.querySelector('[data-autofocus]')?.focus() ?? dialogRef.current?.focus());
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      returnFocus.current?.focus?.();
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal-root modal-${variant}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="modal-scrim" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={`modal-dialog ${className}`}
            initial={variant === 'panel' ? { x: offscreen, opacity: 0 } : { y: 32, opacity: 0 }}
            animate={variant === 'panel' ? { x: 0, opacity: 1 } : { y: 0, opacity: 1 }}
            exit={variant === 'panel' ? { x: offscreen, opacity: 0 } : { y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label={tx({ ar: 'إغلاق', en: 'Close' })}>
              <XIcon size={18} weight="bold" aria-hidden="true" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
