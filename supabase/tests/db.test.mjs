// Database tests for the pilot schema: migrations, access rules and functions.
// Runs the real migration files in an embedded Postgres (PGlite) with small Supabase stand-ins.
//   npm run test:db
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it, before } from 'node:test';
import { fileURLToPath } from 'node:url';

let PGlite;
try {
  ({ PGlite } = await import('@electric-sql/pglite'));
} catch {
  console.error('The database tests need PGlite (embedded Postgres). Install it once with: npm install -D @electric-sql/pglite');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'migrations');
const stubs = readFileSync(join(here, 'supabase-stubs.sql'), 'utf8');
const rollback = readFileSync(join(here, '..', 'rollback', '20261128_pilot_down.sql'), 'utf8');
const migrations = readdirSync(migrationsDir).filter((file) => file.endsWith('.sql')).sort();
const legacyMigrations = migrations.filter((file) => file < '20261128');
const pilotMigrations = migrations.filter((file) => file >= '20261128');

const ID = {
  owner: '11111111-1111-4111-8111-111111111111',
  other: '22222222-2222-4222-8222-222222222222',
  admin: '33333333-3333-4333-8333-333333333333',
  legacyOpen: 'b0000000-0000-4000-8000-000000000001',
  legacyPending: 'b0000000-0000-4000-8000-000000000002',
  legacySentBack: 'b0000000-0000-4000-8000-000000000003',
  legacyHidden: 'b0000000-0000-4000-8000-000000000004',
  otherOpen: 'b0000000-0000-4000-8000-000000000005',
};

const photo = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}.jpg`;

async function migrate(db, files) {
  for (const file of files) await db.exec(readFileSync(join(migrationsDir, file), 'utf8'));
}

// Data the way the Express API left it: cents, original proofs, the old review statuses.
async function seedLegacy(db, { currency = 'JOD' } = {}) {
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${ID.owner}', 'owner@example.com', '{"display_name":"Owner"}'),
      ('${ID.other}', 'other@example.com', '{}'),
      ('${ID.admin}', 'admin@example.com', '{}');
    update public.profiles set is_admin = true where id = '${ID.admin}';

    insert into storage.buckets (id, name, public) values ('bill-proofs', 'bill-proofs', false) on conflict do nothing;
    insert into storage.objects (bucket_id, name) values ('bill-proofs', '${ID.owner}/original-1');

    insert into public.bills (id, requester_id, biller_name, reference, bio, category, amount_cents, currency, proof_path, proof_kind, status) values
      ('${ID.legacyOpen}',     '${ID.owner}', 'شركة الكهرباء', '123456789', 'أب لأربعة أطفال', 'electricity', 4280, '${currency}', '${ID.owner}/original-1', 'image', 'open'),
      ('${ID.legacyPending}',  '${ID.owner}', 'مياهنا',        '0412778319', 'أم تعيل أسرتها', 'water',       1835, 'JOD', '${ID.owner}/original-2', 'image', 'pending_review'),
      ('${ID.legacySentBack}', '${ID.owner}', 'زين',           '0791553208', 'تبحث عن عمل',   'phone',       1450, 'JOD', null, null, 'rejected'),
      ('${ID.legacyHidden}',   '${ID.other}', 'أورنج',          '0796112334', 'بلا دخل',       'internet',    2260, 'JOD', null, null, 'rejected'),
      ('${ID.otherOpen}',      '${ID.other}', 'جامعة اليرموك',  '2019884213', 'طالب جامعي',    'education',  18600, 'JOD', null, null, 'open');

    insert into public.reports (bill_id, type, reporter_key, ip_key, resolved, resolution)
      values ('${ID.legacyHidden}', 'false', 'k', 'i', true, 'upheld');
  `);
}

async function freshDb({ currency } = {}) {
  const db = new PGlite();
  await db.exec(stubs);
  await migrate(db, legacyMigrations);
  await seedLegacy(db, { currency });
  return db;
}

// Run queries as a Supabase role. uid = null means a visitor with the anon key.
async function as(db, role, uid, fn) {
  const claims = uid ? JSON.stringify({ sub: uid, role }) : JSON.stringify({ role });
  await db.exec(`reset role; select set_config('request.jwt.claims', '${claims}', false); set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claims', '', false);`);
  }
}

const anon = (db, fn) => as(db, 'anon', null, fn);
const user = (db, uid, fn) => as(db, 'authenticated', uid, fn);
const service = (db, fn) => as(db, 'service_role', null, fn);

const rows = async (db, sql, params) => (await db.query(sql, params)).rows;
const one = async (db, sql, params) => (await rows(db, sql, params))[0];
const rpc = async (db, name, args = []) => {
  const placeholders = args.map((_, index) => `$${index + 1}`).join(', ');
  const row = await one(db, `select public.${name}(${placeholders}) as result`, args);
  return row.result;
};

function bill(overrides = {}) {
  return {
    billerName: 'شركة الكهرباء الأردنية',
    reference: '987654321',
    bio: 'أب لأربعة أطفال',
    story: 'فقدت عملي منذ أشهر وأحاول تجاوز هذه الفترة.',
    category: 'electricity',
    amountFils: 1234,
    dueDate: '2026-12-31',
    ...overrides,
  };
}

const uploadPhoto = (db, uid, path) => user(db, uid, () => db.query(`insert into storage.objects (bucket_id, name) values ('bill-photos', $1)`, [path]));
const hex = (n) => n.toString(16).padStart(64, '0');

describe('migration from the Express schema', () => {
  it('stops when a bill is not in JOD', async () => {
    const db = await freshDb({ currency: 'USD' });
    await assert.rejects(migrate(db, pilotMigrations), /not in JOD/);
  });

  it('converts cents to fils and maps the old statuses', async () => {
    const db = await freshDb();
    await migrate(db, pilotMigrations);
    const bills = Object.fromEntries((await rows(db, 'select id, amount_fils, status, photo_path, legacy_proof_path, published_at from public.bills')).map((row) => [row.id, row]));

    assert.equal(bills[ID.legacyOpen].amount_fils, 42800);
    assert.equal(bills[ID.legacyOpen].status, 'open');
    assert.ok(bills[ID.legacyOpen].published_at);
    assert.equal(bills[ID.legacyOpen].photo_path, null, 'legacy originals are not shown');
    assert.equal(bills[ID.legacyOpen].legacy_proof_path, `${ID.owner}/original-1`, 'legacy proof path is kept');
    assert.equal(bills[ID.legacyPending].status, 'draft');
    assert.equal(bills[ID.legacySentBack].status, 'draft');
    assert.equal(bills[ID.legacyHidden].status, 'rejected', 'bills hidden after an upheld report stay hidden');
  });
});

describe('pilot schema', () => {
  let db;
  before(async () => {
    db = await freshDb();
    await migrate(db, pilotMigrations);
    await db.exec('grant all on all tables in schema public to service_role;');
  });

  describe('visitors (anon)', () => {
    it('cannot read the tables directly', async () => {
      for (const table of ['bills', 'reports', 'profiles', 'notifications', 'swipes', 'payments']) {
        await anon(db, () => assert.rejects(db.query(`select * from public.${table}`), /permission denied/, table));
      }
    });

    it('sees only open bills, without the owner or the original proof', async () => {
      const list = await anon(db, () => rows(db, 'select * from public.public_bills'));
      assert.deepEqual(list.map((row) => row.id).sort(), [ID.legacyOpen, ID.otherOpen].sort());
      for (const column of ['requester_id', 'legacy_proof_path', 'legacy_proof_kind']) assert.ok(!(column in list[0]), column);
      assert.equal(list[0].is_mine, false);
    });

    it('gets null for a bill that is not open', async () => {
      assert.equal(await anon(db, () => rpc(db, 'get_bill', [ID.legacyPending])), null);
      const open = await anon(db, () => rpc(db, 'get_bill', [ID.legacyOpen]));
      assert.equal(open.id, ID.legacyOpen);
      assert.ok(!('requester_id' in open));
    });

    it('cannot see original proofs or call owner and admin functions', async () => {
      const objects = await anon(db, () => rows(db, `select name from storage.objects where bucket_id = 'bill-proofs'`));
      assert.equal(objects.length, 0);
      await anon(db, () => assert.rejects(rpc(db, 'my_bills'), /permission denied/));
      await anon(db, () => assert.rejects(rpc(db, 'create_bill', [bill()]), /permission denied/));
      await anon(db, () => assert.rejects(rpc(db, 'admin_stats'), /permission denied/));
      await anon(db, () => assert.rejects(db.query(`select public.submit_report($1, 'paid', null, $2, $2)`, [ID.legacyOpen, hex(1)]), /permission denied/));
    });
  });

  describe('owners', () => {
    it('read only their own bills, never the original proof column', async () => {
      const mine = await user(db, ID.owner, () => rows(db, 'select id from public.bills'));
      assert.deepEqual(mine.map((row) => row.id).sort(), [ID.legacyOpen, ID.legacyPending, ID.legacySentBack].sort());
      await user(db, ID.owner, () => assert.rejects(db.query('select legacy_proof_path from public.bills'), /permission denied/));
    });

    it('cannot write bills or protected profile fields directly', async () => {
      await user(db, ID.owner, () => assert.rejects(db.query(`update public.bills set status = 'open' where id = $1`, [ID.legacyPending]), /permission denied/));
      await user(db, ID.owner, () => assert.rejects(db.query(`insert into public.bills (requester_id, biller_name, amount_fils) values ($1, 'x', 1)`, [ID.owner]), /permission denied/));
      await user(db, ID.owner, () => assert.rejects(db.query(`update public.profiles set is_admin = true where id = $1`, [ID.owner]), /permission denied/));
      await user(db, ID.owner, () => assert.rejects(db.query(`update public.reports set resolved = true`), /permission denied/));
    });

    it('edit their own name only', async () => {
      await user(db, ID.owner, () => db.query(`update public.profiles set display_name = 'أبو محمد'`));
      const names = await rows(db, 'select id, display_name from public.profiles order by id');
      assert.equal(names.find((row) => row.id === ID.owner).display_name, 'أبو محمد');
      assert.notEqual(names.find((row) => row.id === ID.other).display_name, 'أبو محمد');
    });

    it('upload photos only as "<random uuid>.jpg", with no owner id in the name', async () => {
      await uploadPhoto(db, ID.owner, photo(1));
      await uploadPhoto(db, ID.other, photo(60));
      await assert.rejects(uploadPhoto(db, ID.owner, `${ID.owner}/${photo(98)}`), /row-level security/);
      await assert.rejects(uploadPhoto(db, ID.owner, photo(98).replace('.jpg', '.png')), /row-level security/);
      await anon(db, () => assert.rejects(db.query(`insert into storage.objects (bucket_id, name) values ('bill-photos', $1)`, [photo(97)]), /row-level security/));
    });

    it('keep an unpublished upload private', async () => {
      const seen = await anon(db, () => rows(db, `select name from storage.objects where bucket_id = 'bill-photos'`));
      assert.equal(seen.length, 0);
      const byOther = await user(db, ID.other, () => rows(db, `select name from storage.objects where bucket_id = 'bill-photos'`));
      assert.deepEqual(byOther.map((row) => row.name), [photo(60)], 'other owners see only their own uploads');
    });

    it('post a bill with a valid photo, published straight away', async () => {
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ amountFils: 0 })]), /bill\.invalid\.amount/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ amountFils: 5000001 })]), /bill\.invalid\.amount/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ amountFils: 12.5 })]), /bill\.invalid\.amount/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ reference: 'ab' })]), /bill\.invalid\.reference/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ story: 'اتصلوا بي على 0791 234 567' })]), /bill\.invalid\.personal_number/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ dueDate: '2026-02-31' })]), /bill\.invalid\.due_date/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill()]), /photo\.invalid/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ photoPath: `${ID.owner}/${photo(1)}` })]), /photo\.invalid/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ photoPath: photo(50) })]), /photo\.missing/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ photoPath: photo(60) })]), /photo\.missing/, 'someone else’s upload'));

      const created = await user(db, ID.owner, () => rpc(db, 'create_bill', [bill({ photoPath: photo(1), story: 'دفعت 10 دنانير من أصل 50' })]));
      assert.equal(created.status, 'open');
      assert.equal(created.amount_fils, 1234, '1.234 JOD is stored exactly');
      assert.equal(created.is_mine, true);
      ID.created = created.id;

      await user(db, ID.owner, () => assert.rejects(rpc(db, 'create_bill', [bill({ photoPath: photo(1) })]), /photo\.in_use/));

      const visible = await anon(db, () => rows(db, `select name from storage.objects where bucket_id = 'bill-photos'`));
      assert.deepEqual(visible.map((row) => row.name), [photo(1)]);
      const feed = await user(db, ID.owner, () => rows(db, 'select id, is_mine from public.public_bills where id = $1', [created.id]));
      assert.equal(feed[0].is_mine, true);
    });

    it('cannot edit or change someone else’s bill', async () => {
      await user(db, ID.other, () => assert.rejects(rpc(db, 'update_bill', [ID.created, bill()]), /bill\.not_found/));
      await user(db, ID.other, () => assert.rejects(rpc(db, 'set_bill_status', [ID.created, 'paid']), /bill\.not_found/));
      const full = await user(db, ID.other, () => rpc(db, 'get_bill', [ID.created]));
      assert.ok(!('requester_id' in full), 'other owners get the public view');
    });

    it('replace the photo, then delete the old one but not the one in use', async () => {
      await uploadPhoto(db, ID.owner, photo(2));
      const result = await user(db, ID.owner, () => rpc(db, 'update_bill', [ID.created, bill({ amountFils: 1000, photoPath: photo(2) })]));
      assert.equal(result.replaced_photo_path, photo(1));
      assert.equal(result.bill.photo_path, photo(2));
      assert.equal(result.bill.status, 'open');

      await user(db, ID.owner, () => db.query(`delete from storage.objects where bucket_id = 'bill-photos' and name = $1`, [photo(2)]));
      await user(db, ID.owner, () => db.query(`delete from storage.objects where bucket_id = 'bill-photos' and name = $1`, [photo(1)]));
      await user(db, ID.other, () => db.query(`delete from storage.objects where bucket_id = 'bill-photos' and name = $1`, [photo(2)]));
      const left = await rows(db, `select name from storage.objects where bucket_id = 'bill-photos' and owner_id = $1 order by name`, [ID.owner]);
      assert.deepEqual(left.map((row) => row.name), [photo(2)]);
    });

    it('resolve, withdraw and republish within the allowed moves', async () => {
      const paid = await user(db, ID.owner, () => rpc(db, 'set_bill_status', [ID.created, 'paid']));
      assert.equal(paid.status, 'paid');
      assert.equal((await anon(db, () => rows(db, 'select id from public.public_bills where id = $1', [ID.created]))).length, 0);
      assert.equal((await anon(db, () => rows(db, `select name from storage.objects where bucket_id = 'bill-photos'`))).length, 0, 'photo hidden once the bill is not open');
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'update_bill', [ID.created, bill()]), /bill\.locked/));
      await user(db, ID.owner, () => rpc(db, 'set_bill_status', [ID.created, 'open']));
      await user(db, ID.owner, () => rpc(db, 'set_bill_status', [ID.created, 'withdrawn']));
      await user(db, ID.owner, () => rpc(db, 'set_bill_status', [ID.created, 'open']));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'set_bill_status', [ID.created, 'rejected']), /status\.not_allowed/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'set_bill_status', [ID.created, 'pending_review']), /status\.invalid/));
    });

    it('need a covered photo before a legacy draft goes live', async () => {
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'set_bill_status', [ID.legacyPending, 'open']), /photo\.required/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'update_bill', [ID.legacyPending, bill({ publish: true })]), /photo\.required/));
      await uploadPhoto(db, ID.owner, photo(3));
      const result = await user(db, ID.owner, () => rpc(db, 'update_bill', [ID.legacyPending, bill({ publish: true, photoPath: photo(3) })]));
      assert.equal(result.bill.status, 'open');
      assert.equal(result.replaced_photo_path, null);
    });
  });

  describe('reports', () => {
    it('can only be sent through the service role', async () => {
      await user(db, ID.other, () => assert.rejects(db.query(`select public.submit_report($1, 'paid', null, $2, $2)`, [ID.created, hex(1)]), /permission denied/));
    });

    it('are deduplicated, rate limited, and notify the owner for partial and false', async () => {
      const send = (type, reporter, ipKey = hex(900), billId = ID.created) =>
        service(db, () => one(db, 'select public.submit_report($1, $2, $3, $4, $5) as r', [billId, type, 'دفعت 5 دنانير', hex(reporter), ipKey])).then((row) => row.r.result);

      assert.equal(await send('partial', 1), 'ok');
      assert.equal(await send('partial', 1), 'duplicate');
      assert.equal(await send('paid', 1, hex(900), ID.legacyPending.replace('2', '9')), 'not_found');
      assert.equal(await send('paid', 1, hex(900), ID.legacySentBack), 'not_found', 'only open bills can be reported');

      for (const [n, billId] of [[2, ID.legacyOpen], [3, ID.otherOpen], [4, ID.legacyPending]]) assert.equal(await send('partial', n, hex(901), billId), 'ok');
      for (let i = 0; i < 4; i += 1) await send(['paid', 'partial', 'false'][i % 3], 50, hex(902), [ID.legacyOpen, ID.otherOpen, ID.legacyPending, ID.created][i]);
      assert.equal(await send('false', 50, hex(902), ID.created), 'ok', 'fifth report in the window is allowed');
      assert.equal(await send('paid', 50, hex(902), ID.otherOpen), 'rate', 'sixth report from one browser is limited');

      const notes = await user(db, ID.owner, () => rows(db, `select kind from public.notifications where bill_id = $1`, [ID.created]));
      assert.ok(notes.some((row) => row.kind === 'partial'));
      await user(db, ID.other, () => db.query(`update public.notifications set read = true`));
      assert.ok((await rows(db, `select read from public.notifications where user_id = $1`, [ID.owner])).every((row) => row.read === false), 'others cannot mark my notifications');
      await user(db, ID.owner, () => assert.rejects(db.query(`update public.notifications set kind = 'approved'`), /permission denied/));
    });

    it('show up for the owner without the hashed keys', async () => {
      const [mine] = await user(db, ID.owner, () => rpc(db, 'my_bills')).then((list) => list.filter((item) => item.id === ID.created));
      assert.ok(mine.reports_count >= 2);
      assert.equal(mine.partial_reports.length, 1);
      assert.equal(mine.partial_reports[0].note, 'دفعت 5 دنانير');
      assert.ok(!JSON.stringify(mine).includes(hex(1)));
    });

    it('a paid claim moves the bill to low priority but never changes it', async () => {
      await service(db, () => db.query(`select public.submit_report($1, 'paid', null, $2, $3)`, [ID.otherOpen, hex(70), hex(970)]));
      const [row] = await anon(db, () => rows(db, 'select low_priority, status, amount_fils from public.public_bills where id = $1', [ID.otherOpen]));
      assert.equal(row.low_priority, true);
      assert.equal(row.status, 'open');
      assert.equal(row.amount_fils, 186000);
    });

    it('editing the bill closes open partial reports', async () => {
      await user(db, ID.owner, () => rpc(db, 'update_bill', [ID.created, bill({ amountFils: 800 })]));
      const open = await rows(db, `select count(*)::int as n from public.reports where bill_id = $1 and type = 'partial' and not resolved`, [ID.created]);
      assert.equal(open[0].n, 0);
    });
  });

  describe('admins', () => {
    it('are refused for everyone else', async () => {
      for (const fn of ['admin_bills', 'admin_stats', 'admin_owners']) {
        await user(db, ID.owner, () => assert.rejects(rpc(db, fn), /auth\.admin_only/, fn));
      }
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'admin_reports', ['open']), /auth\.admin_only/));
    });

    it('read everything they need, with emails masked', async () => {
      const stats = await user(db, ID.admin, () => rpc(db, 'admin_stats'));
      assert.equal(stats.taken_down, 1);
      assert.ok(stats.open >= 3);
      const owners = await user(db, ID.admin, () => rpc(db, 'admin_owners'));
      assert.ok(owners.every((owner) => owner.email.includes('•••@')));
      const allBills = await user(db, ID.admin, () => rows(db, 'select count(*)::int as n from public.bills'));
      assert.equal(allBills[0].n, 6);
    });

    it('resolve reports with the allowed outcomes', async () => {
      const reports = await user(db, ID.admin, () => rpc(db, 'admin_reports', ['open']));
      const partial = reports.find((report) => report.type === 'partial');
      const paid = reports.find((report) => report.type === 'paid' && report.bill_id === ID.otherOpen);
      const falseReport = reports.find((report) => report.type === 'false' && report.bill_id === ID.created);

      await user(db, ID.admin, () => assert.rejects(rpc(db, 'admin_resolve_report', [partial.id, 'upheld']), /report\.invalid_resolution/));
      await user(db, ID.admin, () => rpc(db, 'admin_resolve_report', [partial.id, 'dismissed']));
      await user(db, ID.admin, () => assert.rejects(rpc(db, 'admin_resolve_report', [partial.id, 'dismissed']), /report\.already_resolved/));

      await user(db, ID.admin, () => rpc(db, 'admin_resolve_report', [paid.id, 'restored']));
      const [restored] = await anon(db, () => rows(db, 'select low_priority from public.public_bills where id = $1', [ID.otherOpen]));
      assert.equal(restored.low_priority, false);

      await user(db, ID.admin, () => rpc(db, 'admin_resolve_report', [falseReport.id, 'upheld']));
      const [takenDown] = await rows(db, 'select status from public.bills where id = $1', [ID.created]);
      assert.equal(takenDown.status, 'rejected');
      const removed = await rows(db, `select kind from public.notifications where bill_id = $1 and kind = 'removed'`, [ID.created]);
      assert.equal(removed.length, 1);
    });

    it('take bills down and restore them; owners cannot undo a takedown', async () => {
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'set_bill_status', [ID.created, 'open']), /status\.not_allowed/));
      await user(db, ID.owner, () => assert.rejects(rpc(db, 'update_bill', [ID.created, bill()]), /bill\.locked/));
      const restored = await user(db, ID.admin, () => rpc(db, 'set_bill_status', [ID.created, 'open']));
      assert.equal(restored.status, 'open');
      const approved = await rows(db, `select kind from public.notifications where bill_id = $1 and kind = 'approved'`, [ID.created]);
      assert.equal(approved.length, 1);
      await user(db, ID.admin, () => assert.rejects(rpc(db, 'set_bill_status', [ID.created, 'withdrawn']), /status\.not_allowed/));
      const admin = await user(db, ID.admin, () => rows(db, `select name from storage.objects where bucket_id = 'bill-photos'`));
      assert.ok(admin.length >= 1, 'admins see bill photos');
    });
  });
});

describe('rollback', () => {
  it('returns the Express schema when no amount uses 3 decimals', async () => {
    const db = await freshDb();
    await migrate(db, pilotMigrations);
    await db.exec(rollback);
    const bills = Object.fromEntries((await rows(db, 'select id, amount_cents, status, proof_path from public.bills')).map((row) => [row.id, row]));
    assert.equal(bills[ID.legacyOpen].amount_cents, 4280);
    assert.equal(bills[ID.legacyOpen].proof_path, `${ID.owner}/original-1`);
    assert.equal(bills[ID.legacyPending].status, 'pending_review');
    const anonFeed = await anon(db, () => rows(db, 'select id from public.bills'));
    assert.equal(anonFeed.length, 2, 'old public read policy is back');
  });

  it('refuses when an amount has 3 decimals', async () => {
    const db = await freshDb();
    await migrate(db, pilotMigrations);
    await db.exec(`update public.bills set amount_fils = 1234 where id = '${ID.legacyOpen}'`);
    await assert.rejects(db.exec(rollback), /3 decimals/);
    await db.exec('rollback');
    const [row] = await rows(db, 'select amount_fils from public.bills where id = $1', [ID.legacyOpen]);
    assert.equal(row.amount_fils, 1234, 'nothing changed');
  });
});
