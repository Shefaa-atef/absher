import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Bell, Menu, X, Bookmark, UserRound } from 'lucide-react'
import { useStore } from '@/lib/store'
import { navigate } from '@/lib/router'
import { Button, Logo, cx } from './ui'

const LINKS = [
  { to: '/', label: 'الرئيسية' },
  { to: '/discover', label: 'اكتشف الفواتير' },
  { to: '/how', label: 'كيف يعمل أبشر' },
  { to: '/saved', label: 'المحفوظات' },
]

export const goAddBill = (loggedIn: boolean) => navigate(loggedIn ? '/create' : '/auth?next=/create')

export function Header({ path }: { path: string }) {
  const { user, notifications, bookmarks } = useStore()
  const [open, setOpen] = useState(false)
  const unread = user ? notifications.filter((n) => n.userId === user.id && !n.read).length : 0
  const active = (to: string) => (to === '/' ? path === '/' : path.startsWith(to))

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-6 px-4 lg:h-[72px] lg:px-8">
        <button onClick={() => navigate('/')} aria-label="أبشر — الرئيسية" className="shrink-0">
          <Logo className="h-9 lg:h-10" />
        </button>

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <button
              key={l.to}
              onClick={() => navigate(l.to)}
              className={cx(
                'relative rounded-xl px-3.5 py-2 text-[15px] transition',
                active(l.to) ? 'font-medium text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {l.label}
              {l.to === '/saved' && bookmarks.length > 0 && <span className="num ms-1.5 text-xs text-brown">{bookmarks.length}</span>}
              {active(l.to) && <motion.span layoutId="nav-dot" className="absolute inset-x-3.5 -bottom-[13px] h-[2px] rounded-full bg-ink" />}
            </button>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          {user && (
            <>
              <button
                onClick={() => navigate('/me/notifications')}
                aria-label="الإشعارات"
                className="relative grid size-10 place-items-center rounded-full text-ink hover:bg-ink/5"
              >
                <Bell className="size-[19px]" strokeWidth={1.75} />
                {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-brown ring-2 ring-cream" />}
              </button>
              <button
                onClick={() => navigate('/me')}
                className="hidden h-10 items-center gap-2 rounded-full border border-line bg-white ps-1.5 pe-3.5 text-sm hover:border-[#d6d3cc] sm:flex"
              >
                <span className="grid size-7 place-items-center rounded-full bg-sand text-[13px] font-semibold text-[#6b4d34]">{user.name.slice(0, 1)}</span>
                فواتيري
              </button>
            </>
          )}
          <Button size="sm" className="h-10 px-4" onClick={() => goAddBill(!!user)}>
            <Plus className="size-4" strokeWidth={2} />
            أضف فاتورتك
          </Button>
          <button onClick={() => setOpen(true)} aria-label="القائمة" className="grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden">
            <Menu className="size-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
            <motion.nav
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              className="absolute inset-x-3 top-3 rounded-[24px] bg-white p-3 shadow-lift"
            >
              <div className="flex items-center justify-between px-2 pb-2">
                <Logo className="h-8" />
                <button onClick={() => setOpen(false)} aria-label="إغلاق" className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
                  <X className="size-5" strokeWidth={1.75} />
                </button>
              </div>
              {[...LINKS, user ? { to: '/me', label: 'فواتيري' } : { to: '/auth', label: 'دخول أصحاب الفواتير' }].map((l) => (
                <button
                  key={l.to}
                  onClick={() => (setOpen(false), navigate(l.to))}
                  className={cx('flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-start text-[16px]', active(l.to) ? 'bg-cream font-medium' : 'hover:bg-cream')}
                >
                  {l.label}
                  {l.to === '/saved' && <Bookmark className="size-4 text-muted" strokeWidth={1.75} />}
                  {(l.to === '/me' || l.to === '/auth') && <UserRound className="size-4 text-muted" strokeWidth={1.75} />}
                </button>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 py-10 text-sm text-muted lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-4">
          <Logo className="h-8 opacity-90" />
          <span className="max-w-sm leading-6">منصة أردنية لاكتشاف الفواتير. أبشر لا يجمع الأموال ولا يعالج أي مدفوعات.</span>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <button onClick={() => navigate('/how')} className="hover:text-ink">كيف يعمل</button>
          <button onClick={() => navigate('/how#privacy')} className="hover:text-ink">الخصوصية وشروط النشر</button>
          <button onClick={() => navigate('/admin')} className="hover:text-ink">دخول الإدارة</button>
          <span>© 2025 أبشر</span>
        </div>
      </div>
    </footer>
  )
}
