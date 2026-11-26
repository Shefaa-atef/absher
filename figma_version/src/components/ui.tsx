import { AnimatePresence, motion } from 'motion/react'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X, Check } from 'lucide-react'
import logo from '@/assets/logo.png'
import { useStore } from '@/lib/store'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Logo({ className = 'h-9' }: { className?: string }) {
  return <img src={logo} alt="أبشر | Absher" className={cx('w-auto select-none', className)} draggable={false} />
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'danger'
const variants: Record<Variant, string> = {
  primary: 'bg-blue text-white hover:bg-blue-deep shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_6px_16px_-8px_rgb(50_93_121/0.6)]',
  secondary: 'bg-white text-ink border border-line hover:border-[#d6d3cc] hover:bg-[#fcfbf9]',
  ghost: 'text-ink hover:bg-ink/[0.04]',
  dark: 'bg-ink text-white hover:bg-black',
  danger: 'bg-[#8c3b2f] text-white hover:bg-[#763026]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-[14px] font-medium transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 whitespace-nowrap',
        size === 'sm' && 'h-9 px-3.5 text-sm rounded-xl',
        size === 'md' && 'h-11 px-5 text-[15px]',
        size === 'lg' && 'h-[52px] px-7 text-base',
        variants[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Modal({
  open,
  onClose,
  children,
  className,
  label,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
  label: string
}) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', on)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className={cx(
              'relative w-full max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-white shadow-lift',
              className ?? 'sm:max-w-lg',
            )}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          >
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="absolute top-4 left-4 z-10 grid size-9 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink"
            >
              <X className="size-[18px]" strokeWidth={1.75} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Toaster() {
  const { toast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            className="flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lift"
          >
            <span className="grid size-5 place-items-center rounded-full bg-white/15">
              <Check className="size-3.5" strokeWidth={2.25} />
            </span>
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
  aside,
}: {
  label: string
  hint?: ReactNode
  error?: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        {aside}
      </span>
      {children}
      {error ? (
        <span className="mt-2 block text-[13px] text-[#9a4a3a]">{error}</span>
      ) : hint ? (
        <span className="mt-2 block text-[13px] leading-6 text-muted">{hint}</span>
      ) : null}
    </label>
  )
}

export const inputCls =
  'w-full rounded-[14px] border border-line bg-white px-4 h-[52px] text-[16px] text-ink placeholder:text-[#a3a59f] outline-none transition focus:border-blue focus:ring-4 focus:ring-blue/10'

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'blue' | 'brown' | 'warn' | 'green' }) {
  const tones = {
    neutral: 'bg-[#f1efea] text-[#555852]',
    blue: 'bg-blue/[0.08] text-blue',
    brown: 'bg-brown/10 text-[#86603f]',
    warn: 'bg-[#f6ecdf] text-[#8a5a2b]',
    green: 'bg-[#e7efe8] text-[#3c6b4a]',
  }
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>{children}</span>
}
