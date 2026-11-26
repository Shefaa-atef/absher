import { config } from '../../config/index.js';
import { supabaseAdmin } from '../../lib/supabase.js';

const IMAGE_URL_TTL_SECONDS = 60 * 60;

// "Paid" and "false" reports push a bill to the end of the deck until an admin restores it
// or dismisses the report. Reports are claims, not proof, so the bill is never hidden automatically.
export function isLowPriority(reports) {
  return reports.some(
    (report) => (report.type === 'paid' || report.type === 'false')
      && report.resolution !== 'restored'
      && report.resolution !== 'dismissed',
  );
}

async function reportsByBill(billIds) {
  if (!billIds.length) return new Map();
  const { data, error } = await supabaseAdmin()
    .from('reports')
    .select('bill_id, type, note, resolved, resolution, created_at')
    .in('bill_id', billIds)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const map = new Map(billIds.map((id) => [id, []]));
  for (const report of data) map.get(report.bill_id).push(report);
  return map;
}

async function signedImageUrls(paths) {
  if (!paths.length) return new Map();
  const { data, error } = await supabaseAdmin()
    .storage.from(config.supabase.proofsBucket)
    .createSignedUrls(paths, IMAGE_URL_TTL_SECONDS);
  if (error) throw error;
  return new Map(data.filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
}

// Shapes bill rows for the frontend: a signed proof URL, the low-priority flag and, for owners
// and admins, report details. Public views drop who posted the bill and where the proof is stored.
export async function presentBills(rows, { view = 'public' } = {}) {
  const [reports, images] = await Promise.all([
    reportsByBill(rows.map((row) => row.id)),
    signedImageUrls(rows.map((row) => row.proof_path).filter(Boolean)),
  ]);

  return rows.map((row) => {
    const billReports = reports.get(row.id) ?? [];
    const { proof_path: proofPath, requester_id: requesterId, ...bill } = row;
    const base = {
      ...bill,
      image_url: proofPath ? images.get(proofPath) ?? null : null,
      image_kind: row.proof_kind ?? (proofPath ? 'image' : null),
      low_priority: isLowPriority(billReports),
    };
    if (view === 'public') return base;
    return {
      ...base,
      requester_id: requesterId,
      reports_count: billReports.length,
      partial_reports: billReports
        .filter((report) => report.type === 'partial' && !report.resolved)
        .map((report) => ({ note: report.note, created_at: report.created_at })),
    };
  });
}

export async function presentBill(row, options) {
  const [bill] = await presentBills([row], options);
  return bill;
}
