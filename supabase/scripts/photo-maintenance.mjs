// Storage housekeeping for the pilot. Run by a maintainer, never deployed, never in the browser.
// It needs the service-role key, so keep that key in a git-ignored env file:
//
//   node --env-file=supabase/.env.maintenance supabase/scripts/photo-maintenance.mjs <task> [--apply]
//
// supabase/.env.maintenance:  SUPABASE_URL=...  SUPABASE_SERVICE_ROLE_KEY=...
//
// Tasks (all dry runs unless --apply is given):
//   orphans            delete covered photos no bill uses, older than a day (failed or replaced uploads)
//   retention          delete the photos of bills that are paid or withdrawn for 30+ days,
//                      or removed by the team for 90+ days, and clear their photo_path
//   quarantine-legacy  move every ORIGINAL photo in 'bill-proofs' under quarantine/. Moving breaks
//                      any signed link the old Express API handed out, at once. Nothing is deleted.
import { createClient } from '@supabase/supabase-js';

const PHOTOS = 'bill-photos';
const LEGACY = 'bill-proofs';
const DAY = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = { paid: 30, withdrawn: 30, rejected: 90 };

const [task, flag] = process.argv.slice(2);
const apply = flag === '--apply';
const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;

if (!['orphans', 'retention', 'quarantine-legacy'].includes(task) || !url || !key) {
  console.error('Usage: node --env-file=supabase/.env.maintenance supabase/scripts/photo-maintenance.mjs <orphans|retention|quarantine-legacy> [--apply]');
  console.error('Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const say = (line) => console.log(`${apply ? '' : '[dry run] '}${line}`);

// Every object under a prefix, following one level of folders (how both buckets are laid out).
async function listAll(bucket, prefix = '') {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) files.push(...(await listAll(bucket, path)));
      else files.push({ path, createdAt: new Date(item.created_at) });
    }
    if (data.length < 1000) return files;
  }
}

async function referencedPhotos() {
  const paths = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('bills').select('photo_path').not('photo_path', 'is', null).range(from, from + 999);
    if (error) throw error;
    data.forEach((row) => paths.add(row.photo_path));
    if (data.length < 1000) return paths;
  }
}

async function removeObjects(bucket, paths) {
  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await db.storage.from(bucket).remove(paths.slice(index, index + 100));
    if (error) throw error;
  }
}

async function orphans() {
  const [objects, used] = await Promise.all([listAll(PHOTOS), referencedPhotos()]);
  const stale = objects.filter((object) => !used.has(object.path) && Date.now() - object.createdAt.getTime() > DAY).map((object) => object.path);
  say(`${stale.length} unused photo(s) older than a day, of ${objects.length} in ${PHOTOS}.`);
  if (apply && stale.length) await removeObjects(PHOTOS, stale);
}

async function retention() {
  let total = 0;
  for (const [status, days] of Object.entries(RETENTION_DAYS)) {
    const before = new Date(Date.now() - days * DAY).toISOString();
    const { data, error } = await db.from('bills').select('id, photo_path').eq('status', status).lt('updated_at', before).not('photo_path', 'is', null);
    if (error) throw error;
    say(`${data.length} ${status} bill(s) unchanged for ${days}+ days still have a photo.`);
    total += data.length;
    if (!apply || !data.length) continue;
    // Clear the reference first, so a bill never points at a missing file.
    const { error: clearError } = await db.from('bills').update({ photo_path: null }).in('id', data.map((bill) => bill.id));
    if (clearError) throw clearError;
    await removeObjects(PHOTOS, data.map((bill) => bill.photo_path));
  }
  say(`${total} photo(s) ${apply ? 'deleted' : 'would be deleted'}.`);
}

async function quarantineLegacy() {
  const objects = (await listAll(LEGACY)).filter((object) => !object.path.startsWith('quarantine/'));
  say(`${objects.length} original photo(s) in ${LEGACY} to move under quarantine/.`);
  if (!apply) return;
  for (const object of objects) {
    const { error } = await db.storage.from(LEGACY).move(object.path, `quarantine/${object.path}`);
    if (error) throw error;
  }
  // Keep the database pointing at the moved files, so the record stays complete.
  const { data, error } = await db.from('bills').select('id, legacy_proof_path').not('legacy_proof_path', 'is', null).not('legacy_proof_path', 'like', 'quarantine/%');
  if (error) throw error;
  for (const bill of data) {
    const { error: updateError } = await db.from('bills').update({ legacy_proof_path: `quarantine/${bill.legacy_proof_path}` }).eq('id', bill.id);
    if (updateError) throw updateError;
  }
  say(`Moved ${objects.length} file(s) and updated ${data.length} bill(s).`);
}

const tasks = { orphans, retention, 'quarantine-legacy': quarantineLegacy };
try {
  await tasks[task]();
} catch (error) {
  console.error(`Failed: ${error.message}`);
  process.exit(1);
}
