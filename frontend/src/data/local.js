import { device } from './device.js';
import { seedState } from './seed.js';

// In-browser implementation of the data API, used by the demo build (VITE_DATA_SOURCE=local).
// It mirrors the Express API: same bill shape, same rules (review before publishing, reports move
// bills to the end, owners get notifications). Everything lives in localStorage.
const KEY = 'absher:demo:v1';
const REPORT_WINDOW_MS = 10 * 60 * 1000;
const REPORT_MAX = 5;
const listeners = new Set();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (parsed?.bills) return parsed;
  } catch {
    // ignore and reseed
  }
  return seedState();
}

let db = load();

function commit(next) {
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Storage full (large images) or blocked: keep the change in memory for this visit.
  }
  listeners.forEach((listener) => listener());
}

// A short pause so loading states behave like the real API.
const settle = (value, ms = 220) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
const now = () => new Date().toISOString();

const currentUser = () => {
  const profile = db.profiles.find((item) => item.id === db.sessionUserId);
  return profile ? { id: profile.id, email: profile.email, isAdmin: profile.is_admin, displayName: profile.display_name } : null;
};

// Errors carry both languages so the UI can show them in the page language (see txError).
const fail = (localized, status = 400, details) => {
  const error = new Error(localized.ar);
  error.localized = localized;
  error.status = status;
  error.details = details;
  return error;
};

function requireUser() {
  const user = currentUser();
  if (!user) throw fail({ ar: 'سجّل الدخول أولاً.', en: 'Sign in first.' }, 401);
  return user;
}

function requireAdmin() {
  const user = requireUser();
  if (!user.isAdmin) throw fail({ ar: 'هذه الصفحة للإدارة فقط.', en: 'This page is for admins only.' }, 403);
  return user;
}

const reportsOf = (billId) => db.reports.filter((report) => report.bill_id === billId);

const isLowPriority = (billId) =>
  reportsOf(billId).some(
    (report) => (report.type === 'paid' || report.type === 'false') && report.resolution !== 'restored' && report.resolution !== 'dismissed',
  );

function present(bill, view = 'public') {
  const reports = reportsOf(bill.id);
  const { requester_id: requesterId, ...rest } = bill;
  const base = { ...rest, low_priority: isLowPriority(bill.id) };
  if (view === 'public') return base;
  return {
    ...base,
    requester_id: requesterId,
    reports_count: reports.length,
    partial_reports: reports.filter((report) => report.type === 'partial' && !report.resolved).map(({ note, created_at }) => ({ note, created_at })),
  };
}

const byNewest = (a, b) => b.created_at.localeCompare(a.created_at);

function validate(input) {
  const reference = (input.reference ?? '').trim();
  if ((input.billerName ?? '').trim().length < 2) throw fail({ ar: 'اكتب اسم الجهة المصدرة للفاتورة.', en: 'Enter the biller name.' });
  if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) throw fail({ ar: 'تحقق من رقم الفاتورة.', en: 'Check the bill number.' });
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0 || input.amountCents > 500000) throw fail({ ar: 'تحقق من المبلغ.', en: 'Check the amount.' });
  const bio = (input.bio ?? '').trim();
  if (bio.length < 3 || bio.length > 40) throw fail({ ar: 'النبذة بين 3 و40 حرفاً.', en: 'The short line must be 3 to 40 characters.' });
  return {
    biller_name: input.billerName.trim(),
    reference,
    bio,
    story: (input.story ?? '').trim() || null,
    category: input.category ?? 'other',
    amount_cents: input.amountCents,
    currency: input.currency ?? 'JOD',
    due_date: input.dueDate || null,
  };
}

// Downscale images so they fit in localStorage. PDFs are kept as "attached" without their content.
async function storeProof(file) {
  if (!file) return {};
  if (file.type === 'application/pdf') return { image_url: null, image_kind: 'pdf' };
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return { image_url: canvas.toDataURL('image/jpeg', 0.82), image_kind: 'image' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const local = {
  mode: 'local',

  auth: {
    current: () => settle(currentUser(), 120),
    onChange(callback) {
      const listener = () => callback(currentUser());
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // The demo signs in straight away instead of emailing a link.
    async signIn(email) {
      const clean = email.trim().toLowerCase();
      let profile = db.profiles.find((item) => item.email === clean);
      if (!profile) {
        profile = { id: uid('u'), email: clean, display_name: '', city: '', bio: '', is_admin: false, created_at: now() };
        commit({ ...db, profiles: [...db.profiles, profile] });
      }
      commit({ ...db, sessionUserId: profile.id });
      return settle({ mode: 'instant' }, 400);
    },
    async signOut() {
      commit({ ...db, sessionUserId: null });
    },
  },

  bills: {
    feed() {
      const userId = db.sessionUserId;
      const open = db.bills.filter((bill) => bill.status === 'open' && bill.requester_id !== userId).sort(byNewest).map((bill) => present(bill));
      return settle({ bills: [...open.filter((bill) => !bill.low_priority), ...open.filter((bill) => bill.low_priority)] }, 380);
    },
    get(id) {
      const bill = db.bills.find((item) => item.id === id);
      const isOwner = bill && bill.requester_id === db.sessionUserId;
      if (!bill || (bill.status !== 'open' && !isOwner)) return Promise.reject(fail({ ar: 'لم نجد هذه الفاتورة.', en: 'We couldn’t find this bill.' }, 404));
      return settle({ bill: present(bill, isOwner ? 'owner' : 'public') });
    },
    getMany(ids) {
      const bills = ids.map((id) => db.bills.find((bill) => bill.id === id)).filter((bill) => bill?.status === 'open').map((bill) => present(bill));
      return settle({ bills });
    },
    async mine() {
      const user = requireUser();
      return settle({ bills: db.bills.filter((bill) => bill.requester_id === user.id).sort(byNewest).map((bill) => present(bill, 'owner')) });
    },
    async create(input, file) {
      const user = requireUser();
      if (!file) throw fail({ ar: 'أرفق صورة الفاتورة.', en: 'Attach a photo of the bill.' });
      const bill = {
        id: uid('b'),
        requester_id: user.id,
        ...validate(input),
        ...(await storeProof(file)),
        status: 'pending_review',
        created_at: now(),
        updated_at: now(),
      };
      commit({ ...db, bills: [bill, ...db.bills] });
      return settle({ bill: present(bill, 'owner') }, 600);
    },
    async update(id, input, file) {
      const user = requireUser();
      const existing = db.bills.find((bill) => bill.id === id && bill.requester_id === user.id);
      if (!existing) throw fail({ ar: 'لم نجد هذه الفاتورة.', en: 'We couldn’t find this bill.' }, 404);
      const updated = {
        ...existing,
        ...validate(input),
        ...(file ? await storeProof(file) : {}),
        status: existing.status === 'rejected' ? 'pending_review' : existing.status,
        updated_at: now(),
      };
      commit({
        ...db,
        bills: db.bills.map((bill) => (bill.id === id ? updated : bill)),
        reports: db.reports.map((report) =>
          report.bill_id === id && report.type === 'partial' && !report.resolved ? { ...report, resolved: true, resolution: 'dismissed' } : report,
        ),
      });
      return settle({ bill: present(updated, 'owner') }, 500);
    },
  },

  reports: {
    async submit(billId, type, note) {
      if (device.hasReported(billId, type)) return settle('duplicate');
      if (device.recentReports(REPORT_WINDOW_MS) >= REPORT_MAX) return settle('rate');
      const bill = db.bills.find((item) => item.id === billId && item.status === 'open');
      if (!bill) throw fail({ ar: 'لم نجد هذه الفاتورة.', en: 'We couldn’t find this bill.' }, 404);
      const report = { id: uid('r'), bill_id: billId, type, note: note?.trim() || null, resolved: false, resolution: null, created_at: now() };
      const notifications = type === 'partial' || type === 'false'
        ? [{ id: uid('n'), user_id: bill.requester_id, bill_id: billId, kind: type, read: false, created_at: now() }, ...db.notifications]
        : db.notifications;
      commit({ ...db, reports: [report, ...db.reports], notifications });
      device.recordReport(billId, type, REPORT_WINDOW_MS);
      return settle('ok', 400);
    },
    limits: { max: REPORT_MAX, windowMinutes: REPORT_WINDOW_MS / 60000 },
  },

  notifications: {
    async list() {
      const user = requireUser();
      const notifications = db.notifications
        .filter((item) => item.user_id === user.id)
        .sort(byNewest)
        .map((item) => {
          const bill = db.bills.find((entry) => entry.id === item.bill_id);
          return { ...item, bill: bill ? { id: bill.id, bio: bill.bio, amount_cents: bill.amount_cents, currency: bill.currency, status: bill.status } : null };
        });
      return settle({ notifications });
    },
    async markRead() {
      const user = requireUser();
      commit({ ...db, notifications: db.notifications.map((item) => (item.user_id === user.id ? { ...item, read: true } : item)) });
    },
    unreadCount() {
      const user = currentUser();
      return Promise.resolve(user ? db.notifications.filter((item) => item.user_id === user.id && !item.read).length : 0);
    },
  },

  profile: {
    async get() {
      const user = requireUser();
      const { display_name, city, bio, is_admin } = db.profiles.find((item) => item.id === user.id);
      return settle({ profile: { display_name, city, bio, is_admin } });
    },
    async update(patch) {
      const user = requireUser();
      const allowed = Object.fromEntries(Object.entries(patch).filter(([key]) => ['display_name', 'city', 'bio'].includes(key)));
      commit({ ...db, profiles: db.profiles.map((item) => (item.id === user.id ? { ...item, ...allowed } : item)) });
      return local.profile.get();
    },
  },

  swipes: {
    record: async () => {},
  },

  admin: {
    async review() {
      requireAdmin();
      return settle({ bills: db.bills.filter((bill) => bill.status === 'pending_review').map((bill) => present(bill, 'admin')) });
    },
    async setStatus(id, status) {
      requireAdmin();
      const bill = db.bills.find((item) => item.id === id);
      if (!bill) throw fail({ ar: 'لم نجد هذه الفاتورة.', en: 'We couldn’t find this bill.' }, 404);
      const notifications = bill.status === 'pending_review' && status !== 'pending_review'
        ? [{ id: uid('n'), user_id: bill.requester_id, bill_id: id, kind: status === 'open' ? 'approved' : 'rejected', read: false, created_at: now() }, ...db.notifications]
        : db.notifications;
      commit({ ...db, notifications, bills: db.bills.map((item) => (item.id === id ? { ...item, status } : item)) });
      return settle({ bill: present({ ...bill, status }, 'admin') });
    },
    async reports(show = 'open') {
      requireAdmin();
      const reports = db.reports
        .filter((report) => (show === 'open' ? !report.resolved : true))
        .sort(byNewest)
        .map((report) => {
          const bill = db.bills.find((item) => item.id === report.bill_id);
          return { ...report, bill: bill ? present(bill, 'admin') : null };
        });
      return settle({ reports });
    },
    async resolve(id, resolution) {
      requireAdmin();
      const report = db.reports.find((item) => item.id === id);
      if (!report) throw fail({ ar: 'لم نجد هذا البلاغ.', en: 'We couldn’t find this report.' }, 404);
      commit({
        ...db,
        reports: db.reports.map((item) => (item.id === id ? { ...item, resolved: true, resolution } : item)),
        bills: resolution === 'upheld' && report.type === 'false'
          ? db.bills.map((bill) => (bill.id === report.bill_id ? { ...bill, status: 'rejected' } : bill))
          : db.bills,
      });
      return settle({ report: { ...report, resolved: true, resolution } });
    },
    async bills() {
      requireAdmin();
      return settle({ bills: [...db.bills].sort(byNewest).map((bill) => present(bill, 'admin')) });
    },
    async owners() {
      requireAdmin();
      const owners = db.profiles
        .map((profile) => ({ ...profile, bills_count: db.bills.filter((bill) => bill.requester_id === profile.id).length }))
        .filter((profile) => profile.bills_count > 0)
        .map(({ email, ...profile }) => ({ ...profile, email: `${email.slice(0, 2)}•••@${email.split('@')[1]}` }));
      return settle({ owners });
    },
    async stats() {
      requireAdmin();
      const open = db.bills.filter((bill) => bill.status === 'open');
      const byCategory = {};
      open.forEach((bill) => { byCategory[bill.category] = (byCategory[bill.category] ?? 0) + 1; });
      return settle({
        stats: {
          open: open.length,
          pending: db.bills.filter((bill) => bill.status === 'pending_review').length,
          low_priority: open.filter((bill) => isLowPriority(bill.id)).length,
          open_reports: db.reports.filter((report) => !report.resolved).length,
          owners: new Set(db.bills.map((bill) => bill.requester_id)).size,
          open_amount_cents: open.reduce((sum, bill) => sum + bill.amount_cents, 0),
          by_category: byCategory,
        },
      });
    },
  },

  // Demo only: start over with the sample data.
  reset() {
    commit(seedState());
  },
};
