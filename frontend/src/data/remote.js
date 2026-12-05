import { getSupabase } from '../lib/supabase.js';
import { device } from './device.js';
import { appError, fromSupabase } from './errors.js';

// Data API backed by Supabase directly (VITE_DATA_SOURCE=remote). Same interface as ./local.js,
// so pages don't know which one they use.
//
// Reads use the public_bills view (visitors) or RLS-protected tables (owners). Every write and
// every admin read is a database function that checks the caller itself
// (supabase/migrations/20261128000400_pilot_functions.sql). Reports go through the report-bill
// Edge Function. Only the browser's public anon / publishable key is used here.

const PHOTO_BUCKET = 'bill-photos';
// Short links: a bill that is taken down stops getting new links at once, and old ones expire soon.
const PHOTO_LINK_SECONDS = 10 * 60;
const FEED_SIZE = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sb = () => getSupabase();

async function run(query) {
  const { data, error } = await query;
  if (error) throw fromSupabase(error);
  return data;
}

// Adds a short-lived image_url to each bill with a photo. Storage policies decide who may sign:
// anyone for open bills, the owner and admins for the rest.
async function withPhotos(bills) {
  const paths = [...new Set(bills.map((bill) => bill.photo_path).filter(Boolean))];
  let urls = new Map();
  if (paths.length) {
    const { data, error } = await sb().storage.from(PHOTO_BUCKET).createSignedUrls(paths, PHOTO_LINK_SECONDS);
    if (!error) urls = new Map(data.filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
  }
  return bills.map((bill) => ({
    ...bill,
    image_url: bill.photo_path ? urls.get(bill.photo_path) ?? null : null,
    image_kind: bill.photo_path ? 'image' : null,
  }));
}

const withPhoto = async (bill) => (await withPhotos([bill]))[0];

// The covered JPEG from PhotoEditor. Random name: it appears in public links, so it must not
// identify the owner. Storage records the uploader, which the database checks.
async function uploadPhoto(blob) {
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await sb().storage.from(PHOTO_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
    cacheControl: String(PHOTO_LINK_SECONDS),
  });
  if (error) throw appError('photo.upload_failed');
  return path;
}

// Best effort: anything left behind is removed by supabase/scripts/photo-maintenance.mjs.
async function removePhoto(path) {
  try {
    await sb().storage.from(PHOTO_BUCKET).remove([path]);
  } catch {
    // ignore
  }
}

async function sessionUserId() {
  const { data } = await sb().auth.getSession();
  if (!data.session) throw appError('auth.required', 401);
  return data.session.user.id;
}

async function toUser(session) {
  if (!session?.user) return null;
  const { data: profile } = await sb().from('profiles').select('display_name, is_admin').eq('id', session.user.id).maybeSingle();
  return {
    id: session.user.id,
    email: session.user.email,
    isAdmin: Boolean(profile?.is_admin),
    displayName: profile?.display_name ?? '',
  };
}

const PROFILE_FIELDS = 'display_name, city, bio, is_admin';
const EDITABLE_PROFILE = ['display_name', 'city', 'bio'];

export const remote = {
  mode: 'remote',

  auth: {
    async current() {
      const { data } = await sb().auth.getSession();
      return toUser(data.session);
    },
    onChange(callback) {
      // Supabase advises against awaiting other Supabase calls inside this callback, so defer.
      const { data } = sb().auth.onAuthStateChange((_event, session) => {
        setTimeout(() => toUser(session).then(callback), 0);
      });
      return () => data.subscription.unsubscribe();
    },
    async signInWithPassword(email, password) {
      const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    },
    async signIn(email, nextPath = '/me') {
      // Static hosts must return to the app entry so the auth client can read the callback.
      const base = import.meta.env.BASE_URL;
      const redirect = new URL(base === '/' ? nextPath : base, window.location.origin);
      const { error } = await sb().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirect.toString() },
      });
      if (error) throw error;
      return { mode: 'link' };
    },
    async signOut() {
      const { error } = await sb().auth.signOut();
      if (error) throw error;
    },
  },

  bills: {
    // Open bills, normal ones first, newest first. Signed-in owners don't see their own.
    async feed() {
      const rows = await run(
        sb().from('public_bills').select('*').eq('is_mine', false)
          .order('low_priority', { ascending: true })
          .order('published_at', { ascending: false, nullsFirst: false })
          .limit(FEED_SIZE),
      );
      return { bills: await withPhotos(rows) };
    },
    // Owners and admins get the full view; everyone else only an open bill.
    async get(id) {
      if (!UUID.test(id)) throw appError('bill.not_found', 404);
      const bill = await run(sb().rpc('get_bill', { p_id: id }));
      if (!bill) throw appError('bill.not_found', 404);
      return { bill: await withPhoto(bill) };
    },
    // Saved bills that are still open, in the saved order.
    async getMany(ids) {
      const valid = ids.filter((id) => UUID.test(id));
      if (!valid.length) return { bills: [] };
      const rows = await run(sb().from('public_bills').select('*').in('id', valid));
      const byId = new Map((await withPhotos(rows)).map((bill) => [bill.id, bill]));
      return { bills: valid.map((id) => byId.get(id)).filter(Boolean) };
    },
    async mine() {
      return { bills: await withPhotos(await run(sb().rpc('my_bills'))) };
    },
    // Upload the covered photo, then publish. If publishing fails, the upload is removed again.
    async create(input, photo) {
      if (!photo) throw appError('photo.required');
      const photoPath = await uploadPhoto(photo);
      try {
        return { bill: await withPhoto(await run(sb().rpc('create_bill', { p: { ...input, photoPath } }))) };
      } catch (error) {
        await removePhoto(photoPath);
        throw error;
      }
    },
    async update(id, input, photo) {
      const photoPath = photo ? await uploadPhoto(photo) : null;
      try {
        const result = await run(sb().rpc('update_bill', { p_id: id, p: { ...input, ...(photoPath ? { photoPath } : {}) } }));
        if (result.replaced_photo_path) await removePhoto(result.replaced_photo_path);
        return { bill: await withPhoto(result.bill) };
      } catch (error) {
        if (photoPath) await removePhoto(photoPath);
        throw error;
      }
    },
    // Owner moves: publish a draft, mark paid, take down, republish (see ./billStatus.js).
    async setStatus(id, status) {
      return { bill: await withPhoto(await run(sb().rpc('set_bill_status', { p_id: id, p_status: status }))) };
    },
  },

  reports: {
    async submit(billId, type, note) {
      const { error } = await sb().functions.invoke('report-bill', {
        body: { billId, type, note, clientId: device.clientId() },
      });
      if (!error) return 'ok';
      const payload = await error.context?.json?.().catch(() => null);
      if (payload?.result === 'duplicate') return 'duplicate';
      if (payload?.result === 'rate') return 'rate';
      if (payload?.result === 'not_found') throw appError('bill.not_found', 404);
      throw error;
    },
    limits: { max: 5, windowMinutes: 10 },
  },

  notifications: {
    async list() {
      const notifications = await run(
        sb().from('notifications')
          .select('id, bill_id, kind, read, created_at, bill:bills(id, bio, amount_fils, currency, status)')
          .order('created_at', { ascending: false })
          .limit(100),
      );
      return { notifications };
    },
    async markRead() {
      await run(sb().from('notifications').update({ read: true }).eq('read', false));
    },
    async unreadCount() {
      const { data } = await sb().auth.getSession();
      if (!data.session) return 0;
      const { count, error } = await sb().from('notifications').select('id', { count: 'exact', head: true }).eq('read', false);
      if (error) throw fromSupabase(error);
      return count ?? 0;
    },
  },

  profile: {
    async get() {
      const id = await sessionUserId();
      return { profile: await run(sb().from('profiles').select(PROFILE_FIELDS).eq('id', id).single()) };
    },
    async update(patch) {
      const id = await sessionUserId();
      const allowed = Object.fromEntries(Object.entries(patch).filter(([key]) => EDITABLE_PROFILE.includes(key)));
      return { profile: await run(sb().from('profiles').update(allowed).eq('id', id).select(PROFILE_FIELDS).single()) };
    },
  },

  // Swipes stay on the device; nothing is sent.
  swipes: {
    async record(billId) {
      device.recordSwipe(billId);
    },
  },

  admin: {
    async bills() {
      return { bills: await withPhotos(await run(sb().rpc('admin_bills'))) };
    },
    async setStatus(id, status) {
      return { bill: await withPhoto(await run(sb().rpc('set_bill_status', { p_id: id, p_status: status }))) };
    },
    async reports(show = 'open') {
      const reports = await run(sb().rpc('admin_reports', { p_show: show }));
      const bills = new Map((await withPhotos(reports.map((report) => report.bill).filter(Boolean))).map((bill) => [bill.id, bill]));
      return { reports: reports.map((report) => ({ ...report, bill: report.bill ? bills.get(report.bill.id) : null })) };
    },
    async resolve(id, resolution) {
      return { report: await run(sb().rpc('admin_resolve_report', { p_id: id, p_resolution: resolution })) };
    },
    async owners() {
      return { owners: await run(sb().rpc('admin_owners')) };
    },
    async stats() {
      return { stats: await run(sb().rpc('admin_stats')) };
    },
  },

  reset: null,
};
