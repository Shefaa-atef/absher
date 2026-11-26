import { api } from '../lib/api.js';
import { getSupabase } from '../lib/supabase.js';
import { device } from './device.js';

// Data API backed by the Express server and Supabase (VITE_DATA_SOURCE=remote).
// Same interface as ./local.js, so pages don't know which one they use.

async function toUser(session) {
  if (!session?.user) return null;
  let profile = null;
  try {
    ({ profile } = await api.get('/profiles/me'));
  } catch {
    // Profile row missing or API down: the user is still signed in.
  }
  return {
    id: session.user.id,
    email: session.user.email,
    isAdmin: Boolean(profile?.is_admin),
    displayName: profile?.display_name ?? '',
  };
}

async function uploadProof(file) {
  if (!file) return {};
  const { path, token } = await api.post('/bills/proof-upload-url');
  const { error } = await getSupabase().storage.from('bill-proofs').uploadToSignedUrl(path, token, file);
  if (error) throw error;
  return { proofPath: path, proofKind: file.type === 'application/pdf' ? 'pdf' : 'image' };
}

export const remote = {
  mode: 'remote',

  auth: {
    async current() {
      const { data } = await getSupabase().auth.getSession();
      return toUser(data.session);
    },
    onChange(callback) {
      const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
        toUser(session).then(callback);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, nextPath = '/me') {
      const { error } = await getSupabase().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: new URL(nextPath, window.location.origin).toString() },
      });
      if (error) throw error;
      return { mode: 'link' };
    },
    async signOut() {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
    },
  },

  bills: {
    feed: () => api.get('/bills/feed'),
    get: (id) => api.get(`/bills/${id}`),
    async getMany(ids) {
      const results = await Promise.allSettled(ids.map((id) => api.get(`/bills/${id}`)));
      return { bills: results.filter((result) => result.status === 'fulfilled').map((result) => result.value.bill).filter((bill) => bill.status === 'open') };
    },
    mine: () => api.get('/bills/mine'),
    async create(input, file) {
      return api.post('/bills', { ...input, ...(await uploadProof(file)) });
    },
    async update(id, input, file) {
      return api.patch(`/bills/${id}`, { ...input, ...(await uploadProof(file)) });
    },
  },

  reports: {
    async submit(billId, type, note) {
      try {
        await api.post('/reports', { billId, type, note, clientId: device.clientId() });
        return 'ok';
      } catch (error) {
        if (error.details?.code === 'duplicate') return 'duplicate';
        if (error.details?.code === 'rate') return 'rate';
        throw error;
      }
    },
    limits: { max: 5, windowMinutes: 10 },
  },

  notifications: {
    list: () => api.get('/notifications'),
    markRead: () => api.post('/notifications/read'),
    async unreadCount() {
      const { notifications } = await api.get('/notifications');
      return notifications.filter((item) => !item.read).length;
    },
  },

  profile: {
    get: () => api.get('/profiles/me'),
    update: (patch) => api.patch('/profiles/me', patch),
  },

  swipes: {
    // Swipes are recorded for signed-in visitors only; anonymous browsing leaves no trace.
    async record(billId, direction) {
      const { data } = await getSupabase().auth.getSession();
      if (data.session) await api.post('/swipes', { billId, direction }).catch(() => {});
    },
  },

  admin: {
    review: () => api.get('/admin/review'),
    setStatus: (id, status) => api.post(`/admin/bills/${id}/status`, { status }),
    reports: (show = 'open') => api.get(`/admin/reports?show=${show}`),
    resolve: (id, resolution) => api.post(`/admin/reports/${id}/resolve`, { resolution }),
    bills: () => api.get('/admin/bills'),
    owners: () => api.get('/admin/owners'),
    stats: () => api.get('/admin/stats'),
  },

  reset: null,
};
