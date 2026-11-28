import { checkBillInput, toBillFields } from '../features/bills/billInput.js';
import { canMove, EDITABLE_STATUSES, needsPhotoFor } from './billStatus.js';
import { device } from './device.js';
import { appError } from './errors.js';
import { seedState } from './seed.js';

// In-browser implementation of the data API, used by the demo build (VITE_DATA_SOURCE=local).
// It follows the same rules as the Supabase functions: bills go live when the owner publishes a
// covered photo, owners and admins change status within ./billStatus.js, reports move bills to the
// end and notify owners. Everything lives in localStorage.
const KEY = 'absher:demo:v2'; // v2: amounts in fils, no review step
const REPORT_WINDOW_MS = 10 * 60 * 1000;
const REPORT_MAX = 5;
const DEMO_PHOTO_MAX_SIDE = 900; // small enough for localStorage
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

function requireUser() {
  const user = currentUser();
  if (!user) throw appError('auth.required', 401);
  return user;
}

function requireAdmin() {
  const user = requireUser();
  if (!user.isAdmin) throw appError('auth.admin_only', 403);
  return user;
}

const reportsOf = (billId) => db.reports.filter((report) => report.bill_id === billId);

const isLowPriority = (billId) =>
  reportsOf(billId).some((report) => (report.type === 'paid' || report.type === 'false') && report.resolution !== 'restored' && report.resolution !== 'dismissed');

function present(bill, view = 'public') {
  const reports = reportsOf(bill.id);
  const { requester_id: requesterId, ...rest } = bill;
  const base = { ...rest, low_priority: isLowPriority(bill.id), is_mine: requesterId === db.sessionUserId };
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
  const problem = checkBillInput(input);
  if (problem) throw appError(problem);
  return toBillFields(input);
}

// The covered JPEG, shrunk to a data URL so it fits in localStorage.
async function storePhoto(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, DEMO_PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { photo_path: uid('photo'), image_url: canvas.toDataURL('image/jpeg', 0.82), image_kind: 'image' };
  } finally {
    bitmap.close();
  }
}

const notification = (userId, billId, kind) => ({ id: uid('n'), user_id: userId, bill_id: billId, kind, read: false, created_at: now() });

function changeStatus(id, status, user) {
  const bill = db.bills.find((item) => item.id === id);
  const owner = bill?.requester_id === user.id;
  if (!bill || (!owner && !user.isAdmin)) throw appError('bill.not_found', 404);
  if (!['open', 'paid', 'withdrawn', 'rejected'].includes(status)) throw appError('status.invalid');
  const asOwner = canMove(bill.status, status, { owner });
  if (!asOwner && !canMove(bill.status, status, { admin: user.isAdmin })) throw appError('status.not_allowed');
  if (asOwner && needsPhotoFor(status, { owner }) && !bill.photo_path) throw appError('photo.required');

  const updated = { ...bill, status, published_at: status === 'open' ? bill.published_at ?? now() : bill.published_at, updated_at: now() };
  const notices = [];
  if (!owner && status === 'rejected') notices.push(notification(bill.requester_id, id, 'removed'));
  if (!owner && status === 'open' && bill.status === 'rejected') notices.push(notification(bill.requester_id, id, 'approved'));
  commit({ ...db, notifications: [...notices, ...db.notifications], bills: db.bills.map((item) => (item.id === id ? updated : item)) });
  return updated;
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
      const user = currentUser();
      const full = bill && user && (bill.requester_id === user.id || user.isAdmin);
      if (!bill || (bill.status !== 'open' && !full)) return Promise.reject(appError('bill.not_found', 404));
      return settle({ bill: present(bill, full ? 'owner' : 'public') });
    },
    getMany(ids) {
      const bills = ids.map((id) => db.bills.find((bill) => bill.id === id)).filter((bill) => bill?.status === 'open').map((bill) => present(bill));
      return settle({ bills });
    },
    async mine() {
      const user = requireUser();
      return settle({ bills: db.bills.filter((bill) => bill.requester_id === user.id).sort(byNewest).map((bill) => present(bill, 'owner')) });
    },
    // Published straight away: the owner covered their details and confirmed the photo.
    async create(input, photo) {
      const user = requireUser();
      const fields = validate(input);
      if (!photo) throw appError('photo.required');
      const bill = {
        id: uid('b'),
        requester_id: user.id,
        ...fields,
        ...(await storePhoto(photo)),
        status: 'open',
        published_at: now(),
        created_at: now(),
        updated_at: now(),
      };
      commit({ ...db, bills: [bill, ...db.bills] });
      return settle({ bill: present(bill, 'owner') }, 600);
    },
    async update(id, input, photo) {
      const user = requireUser();
      const existing = db.bills.find((bill) => bill.id === id && bill.requester_id === user.id);
      if (!existing) throw appError('bill.not_found', 404);
      if (!EDITABLE_STATUSES.includes(existing.status)) throw appError('bill.locked');
      const fields = validate(input);
      const stored = photo ? await storePhoto(photo) : {};
      const hasPhoto = Boolean(stored.photo_path || existing.photo_path);
      if (input.publish && !hasPhoto) throw appError('photo.required');
      const updated = {
        ...existing,
        ...fields,
        ...stored,
        status: input.publish ? 'open' : existing.status,
        published_at: input.publish ? existing.published_at ?? now() : existing.published_at,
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
    async setStatus(id, status) {
      const updated = changeStatus(id, status, requireUser());
      return settle({ bill: present(updated, 'owner') });
    },
  },

  reports: {
    async submit(billId, type, note) {
      if (device.hasReported(billId, type)) return settle('duplicate');
      if (device.recentReports(REPORT_WINDOW_MS) >= REPORT_MAX) return settle('rate');
      const bill = db.bills.find((item) => item.id === billId && item.status === 'open');
      if (!bill) throw appError('bill.not_found', 404);
      const report = { id: uid('r'), bill_id: billId, type, note: note?.trim().slice(0, 300) || null, resolved: false, resolution: null, created_at: now() };
      const notifications = type === 'partial' || type === 'false' ? [notification(bill.requester_id, billId, type), ...db.notifications] : db.notifications;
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
          return { ...item, bill: bill ? { id: bill.id, bio: bill.bio, amount_fils: bill.amount_fils, currency: bill.currency, status: bill.status } : null };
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
    async record(billId) {
      device.recordSwipe(billId);
    },
  },

  admin: {
    async setStatus(id, status) {
      const updated = changeStatus(id, status, requireAdmin());
      return settle({ bill: present(updated, 'admin') });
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
    // Same outcomes as admin_resolve_report: partial reports can only be dismissed, and upholding a
    // "wrong information" report takes the bill down.
    async resolve(id, resolution) {
      requireAdmin();
      const report = db.reports.find((item) => item.id === id);
      if (!report) throw appError('report.not_found', 404);
      if (report.resolved) throw appError('report.already_resolved');
      if (!['restored', 'upheld', 'dismissed'].includes(resolution) || (report.type === 'partial' && resolution !== 'dismissed')) {
        throw appError('report.invalid_resolution');
      }
      const bill = db.bills.find((item) => item.id === report.bill_id);
      const takeDown = resolution === 'upheld' && report.type === 'false' && bill && bill.status !== 'rejected';
      commit({
        ...db,
        reports: db.reports.map((item) => (item.id === id ? { ...item, resolved: true, resolution } : item)),
        bills: takeDown ? db.bills.map((item) => (item.id === bill.id ? { ...item, status: 'rejected' } : item)) : db.bills,
        notifications: takeDown ? [notification(bill.requester_id, bill.id, 'removed'), ...db.notifications] : db.notifications,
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
          drafts: db.bills.filter((bill) => bill.status === 'draft').length,
          taken_down: db.bills.filter((bill) => bill.status === 'rejected').length,
          low_priority: open.filter((bill) => isLowPriority(bill.id)).length,
          open_reports: db.reports.filter((report) => !report.resolved).length,
          owners: new Set(db.bills.map((bill) => bill.requester_id)).size,
          open_amount_fils: open.reduce((sum, bill) => sum + bill.amount_fils, 0),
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
