import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Applicant, Bill, Notification, Report, ReportType } from './types'
import { SEED_APPLICANTS, SEED_BILLS, SEED_REPORTS } from './data'
import { uid } from './format'

/*
 * Prototype persistence layer. Everything lives in localStorage so the flows are
 * genuinely interactive; each slice maps 1:1 to a future Supabase table.
 */
const KEY = 'absher:v1'

interface DB {
  bills: Bill[]
  reports: Report[]
  applicants: Applicant[]
  notifications: Notification[]
}

interface Local {
  sessionId: string | null
  admin: boolean
  bookmarks: string[]
  /** `${billId}:${type}` keys this browser already reported — duplicate prevention. */
  reported: string[]
  /** Timestamps of this browser's reports — rate limiting. */
  reportLog: number[]
}

const load = <T,>(k: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(k)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

const seedDB = (): DB => ({ bills: SEED_BILLS, reports: SEED_REPORTS, applicants: SEED_APPLICANTS, notifications: [
  { id: 'n-seed', userId: 'u1', billId: 'b7', kind: 'partial', createdAt: Date.now() - 2 * 86400000, read: false },
] })

export const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 }

export type ReportResult = 'ok' | 'duplicate' | 'rate'

interface Toast { id: string; text: string; tone?: 'default' | 'success' }

interface Store extends DB, Local {
  user: Applicant | null
  toast: Toast | null
  notify: (text: string, tone?: Toast['tone']) => void
  isLowPriority: (id: string) => boolean
  feed: (filter?: (b: Bill) => boolean) => { normal: Bill[]; low: Bill[] }
  toggleBookmark: (id: string) => boolean
  submitReport: (billId: string, type: ReportType, note?: string) => ReportResult
  register: (name: string, phone: string, password: string) => Applicant | string
  login: (phone: string, password: string) => Applicant | string
  logout: () => void
  adminLogin: (ok: boolean) => void
  createBill: (b: Omit<Bill, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>) => Bill
  updateBill: (id: string, patch: Partial<Bill>) => void
  setBillStatus: (id: string, status: Bill['status']) => void
  resolveReport: (id: string, resolution: NonNullable<Report['resolution']>) => void
  markNotificationsRead: () => void
  updateAccount: (patch: Partial<Pick<Applicant, 'name' | 'phone'>>) => void
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => load(KEY, seedDB()))
  const [local, setLocal] = useState<Local>(() =>
    load(KEY + ':local', { sessionId: null, admin: false, bookmarks: [], reported: [], reportLog: [] }),
  )
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number>(0)

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(db)), [db])
  useEffect(() => localStorage.setItem(KEY + ':local', JSON.stringify(local)), [local])

  const notify = useCallback((text: string, tone: Toast['tone'] = 'default') => {
    window.clearTimeout(timer.current)
    setToast({ id: uid('t'), text, tone })
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const isLowPriority = useCallback(
    (id: string) =>
      db.reports.some(
        (r) => r.billId === id && (r.type === 'paid' || r.type === 'false') && r.resolution !== 'restored' && r.resolution !== 'dismissed',
      ),
    [db.reports],
  )

  const feed = useCallback(
    (filter?: (b: Bill) => boolean) => {
      const visible = db.bills
        .filter((b) => b.status === 'active' && (!filter || filter(b)))
        .sort((a, b) => b.createdAt - a.createdAt)
      return { normal: visible.filter((b) => !isLowPriority(b.id)), low: visible.filter((b) => isLowPriority(b.id)) }
    },
    [db.bills, isLowPriority],
  )

  const user = db.applicants.find((a) => a.id === local.sessionId) ?? null

  const value: Store = useMemo(
    () => ({
      ...db,
      ...local,
      user,
      toast,
      notify,
      isLowPriority,
      feed,
      toggleBookmark: (id) => {
        const has = local.bookmarks.includes(id)
        setLocal((l) => ({ ...l, bookmarks: has ? l.bookmarks.filter((x) => x !== id) : [id, ...l.bookmarks] }))
        return !has
      },
      submitReport: (billId, type, note) => {
        const key = `${billId}:${type}`
        if (local.reported.includes(key)) return 'duplicate'
        const recent = local.reportLog.filter((t) => Date.now() - t < RATE_LIMIT.windowMs)
        if (recent.length >= RATE_LIMIT.max) return 'rate'
        const report: Report = { id: uid('r'), billId, type, note: note?.trim() || undefined, createdAt: Date.now(), resolved: false }
        setDb((d) => {
          const bill = d.bills.find((b) => b.id === billId)
          const notifications = [...d.notifications]
          if (bill && (type === 'partial' || type === 'false'))
            notifications.unshift({ id: uid('n'), userId: bill.ownerId, billId, kind: type, createdAt: Date.now(), read: false })
          return { ...d, reports: [report, ...d.reports], notifications }
        })
        setLocal((l) => ({ ...l, reported: [...l.reported, key], reportLog: [...recent, Date.now()] }))
        return 'ok'
      },
      register: (name, phone, password) => {
        if (db.applicants.some((a) => a.phone === phone)) return 'هذا الرقم مسجّل مسبقاً، جرّب تسجيل الدخول.'
        const a: Applicant = { id: uid('u'), name, phone, password, createdAt: Date.now() }
        setDb((d) => ({ ...d, applicants: [...d.applicants, a] }))
        setLocal((l) => ({ ...l, sessionId: a.id }))
        return a
      },
      login: (phone, password) => {
        const a = db.applicants.find((x) => x.phone === phone)
        if (!a || a.password !== password) return 'رقم الهاتف أو كلمة المرور غير صحيحة.'
        setLocal((l) => ({ ...l, sessionId: a.id }))
        return a
      },
      logout: () => setLocal((l) => ({ ...l, sessionId: null })),
      adminLogin: (ok) => setLocal((l) => ({ ...l, admin: ok })),
      createBill: (b) => {
        const bill: Bill = { ...b, id: uid('b'), ownerId: local.sessionId!, status: 'pending', createdAt: Date.now(), updatedAt: Date.now() }
        setDb((d) => ({ ...d, bills: [bill, ...d.bills] }))
        return bill
      },
      updateBill: (id, patch) =>
        setDb((d) => ({
          ...d,
          bills: d.bills.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b)),
          // Updating a bill closes the "please update the amount" requests.
          reports: d.reports.map((r) => (r.billId === id && r.type === 'partial' && !r.resolved ? { ...r, resolved: true, resolution: 'dismissed' } : r)),
        })),
      setBillStatus: (id, status) =>
        setDb((d) => {
          const bill = d.bills.find((b) => b.id === id)
          const notifications = [...d.notifications]
          if (bill && bill.status === 'pending' && status !== 'pending')
            notifications.unshift({ id: uid('n'), userId: bill.ownerId, billId: id, kind: status === 'active' ? 'approved' : 'rejected', createdAt: Date.now(), read: false })
          return { ...d, notifications, bills: d.bills.map((b) => (b.id === id ? { ...b, status } : b)) }
        }),
      resolveReport: (id, resolution) =>
        setDb((d) => ({ ...d, reports: d.reports.map((r) => (r.id === id ? { ...r, resolved: true, resolution } : r)) })),
      markNotificationsRead: () =>
        setDb((d) => ({ ...d, notifications: d.notifications.map((n) => (n.userId === local.sessionId ? { ...n, read: true } : n)) })),
      updateAccount: (patch) =>
        setDb((d) => ({ ...d, applicants: d.applicants.map((a) => (a.id === local.sessionId ? { ...a, ...patch } : a)) })),
      resetDemo: () => {
        setDb(seedDB())
        setLocal({ sessionId: null, admin: false, bookmarks: [], reported: [], reportLog: [] })
      },
    }),
    [db, local, user, toast, notify, isLowPriority, feed],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
