import { supabaseAdmin } from '../../lib/supabase.js';
import { badRequest, notFound } from '../../utils/httpError.js';
import { isLowPriority, presentBill, presentBills } from '../bills/bills.present.js';

const STATUSES = ['pending_review', 'open', 'rejected'];
const RESOLUTIONS = ['restored', 'upheld', 'dismissed'];

const db = () => supabaseAdmin();

export async function listPending() {
  const { data, error } = await db().from('bills').select('*').eq('status', 'pending_review').order('created_at');
  if (error) throw error;
  return presentBills(data, { view: 'admin' });
}

// Publishing or rejecting a bill under review tells its owner.
export async function setStatus(billId, status) {
  if (!STATUSES.includes(status)) throw badRequest(`status must be one of: ${STATUSES.join(', ')}`);
  const { data: bill, error: readError } = await db().from('bills').select('*').eq('id', billId).maybeSingle();
  if (readError) throw readError;
  if (!bill) throw notFound('Bill not found');

  const { data, error } = await db().from('bills').update({ status }).eq('id', billId).select().single();
  if (error) throw error;

  if (bill.status === 'pending_review' && status !== 'pending_review') {
    const { error: notifyError } = await db().from('notifications').insert({
      user_id: bill.requester_id,
      bill_id: billId,
      kind: status === 'open' ? 'approved' : 'rejected',
    });
    if (notifyError) throw notifyError;
  }
  return presentBill(data, { view: 'admin' });
}

export async function listReports(show = 'open') {
  let query = db()
    .from('reports')
    .select('id, bill_id, type, note, resolved, resolution, created_at, bill:bills(*)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (show === 'open') query = query.eq('resolved', false);
  const { data, error } = await query;
  if (error) throw error;

  const bills = await presentBills(data.map((report) => report.bill).filter(Boolean), { view: 'admin' });
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  return data.map(({ bill, ...report }) => ({ ...report, bill: bill ? billById.get(bill.id) : null }));
}

// "Upheld" on a false-information report also hides the bill.
export async function resolveReport(reportId, resolution) {
  if (!RESOLUTIONS.includes(resolution)) throw badRequest(`resolution must be one of: ${RESOLUTIONS.join(', ')}`);
  const { data, error } = await db()
    .from('reports')
    .update({ resolved: true, resolution })
    .eq('id', reportId)
    .select('id, bill_id, type, resolved, resolution')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw notFound('Report not found');

  if (resolution === 'upheld' && data.type === 'false') {
    const { error: hideError } = await db().from('bills').update({ status: 'rejected' }).eq('id', data.bill_id);
    if (hideError) throw hideError;
  }
  return data;
}

export async function listBills() {
  const { data, error } = await db().from('bills').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  return presentBills(data, { view: 'admin' });
}

const maskEmail = (email = '') => {
  const [name, domain] = email.split('@');
  if (!domain) return '';
  return `${name.slice(0, 2)}•••@${domain}`;
};

// Bill owners with their bill counts. Emails are masked: admins don't need the full address here.
export async function listOwners() {
  const [{ data: profiles, error }, { data: bills, error: billsError }, { data: users, error: usersError }] = await Promise.all([
    db().from('profiles').select('id, display_name, city, created_at').order('created_at', { ascending: false }).limit(500),
    db().from('bills').select('requester_id'),
    db().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  if (error) throw error;
  if (billsError) throw billsError;
  if (usersError) throw usersError;

  const emailById = new Map(users.users.map((user) => [user.id, user.email]));
  const counts = new Map();
  for (const bill of bills) counts.set(bill.requester_id, (counts.get(bill.requester_id) ?? 0) + 1);
  return profiles
    .filter((profile) => counts.has(profile.id))
    .map((profile) => ({
      ...profile,
      email: maskEmail(emailById.get(profile.id)),
      bills_count: counts.get(profile.id),
    }));
}

export async function stats() {
  const [{ data: bills, error }, { data: reports, error: reportsError }] = await Promise.all([
    db().from('bills').select('id, status, category, amount_cents, requester_id'),
    db().from('reports').select('bill_id, type, resolved, resolution'),
  ]);
  if (error) throw error;
  if (reportsError) throw reportsError;

  const open = bills.filter((bill) => bill.status === 'open');
  const reportsByBill = new Map();
  for (const report of reports) {
    if (!reportsByBill.has(report.bill_id)) reportsByBill.set(report.bill_id, []);
    reportsByBill.get(report.bill_id).push(report);
  }
  const byCategory = {};
  for (const bill of open) byCategory[bill.category] = (byCategory[bill.category] ?? 0) + 1;

  return {
    open: open.length,
    pending: bills.filter((bill) => bill.status === 'pending_review').length,
    low_priority: open.filter((bill) => isLowPriority(reportsByBill.get(bill.id) ?? [])).length,
    open_reports: reports.filter((report) => !report.resolved).length,
    owners: new Set(bills.map((bill) => bill.requester_id)).size,
    open_amount_cents: open.reduce((sum, bill) => sum + bill.amount_cents, 0),
    by_category: byCategory,
  };
}
