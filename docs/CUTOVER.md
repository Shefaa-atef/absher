# Pilot cutover: Express API to Supabase

The pilot replaces the Express API in one coordinated switch. Production keeps running on the old
stack (Express + the three original migrations) until the complete replacement passes every check
below on a staging copy.

What changes at the switch:

| | Before | After |
|---|---|---|
| Data access | Express API with the service-role key | Browser → Supabase with the anon key; RLS, column grants and database functions |
| Publishing | Admin approves each bill | The owner publishes after covering personal details on the photo |
| Photos | Original upload in `bill-proofs`, shown through signed links | Covered, re-encoded JPEG in `bill-photos`; originals never uploaded |
| Money | `amount_cents` (1/100) | `amount_fils` (1/1000 JOD) |
| Reports | `POST /api/reports` | `report-bill` Edge Function → `submit_report` |
| Swipes | `swipes` table for signed-in users | On the device only |

Files involved:

- `supabase/migrations/20261128000000_…` to `…000400_…`: the five pilot migrations
- `supabase/functions/report-bill/`: the only Edge Function
- `supabase/rollback/20261128_pilot_down.sql`: reverses the migrations (not a migration)
- `supabase/cutover/inventory.sql`: read-only queries to run before and after
- `supabase/scripts/photo-maintenance.mjs`: quarantine originals, clean up orphans, retention
- `frontend/src/data/remote.js`: the new data source (`VITE_DATA_SOURCE=remote`)

## 1. Before anything: local checks

```powershell
npm test
```

```powershell
npm run test:db
```

`test:db` runs every migration, the access rules and the rollback in an embedded Postgres.
It needs PGlite once: `npm install -D @electric-sql/pglite`.

## 2. Back up and take inventory (production, read-only)

1. Database backup. Use the dashboard's backups, or the CLI:

   ```powershell
   npx supabase db dump --linked -f backup-schema.sql
   ```

   ```powershell
   npx supabase db dump --linked --data-only -f backup-data.sql
   ```

2. Storage backup: download every object in `bill-proofs` (dashboard, or a script with the
   service-role key). The cutover never deletes originals, but keep a copy anyway.
3. Run `supabase/cutover/inventory.sql` and save the output next to the backup.
   - **Non-JOD bills:** the first migration stops if any exist. Fix the currency if it was simply
     wrong, or archive the rows. Never convert silently.
   - **Amounts above 5,000 JOD:** the migration stops on these too. Review them by hand.
   - **Who calls the API:** the web app is the only known caller. Check hosting logs for others.
4. Note the time. The old API signs original photos for **1 hour**, so links issued before the
   switch can keep working for up to an hour unless the files are moved (step 5.6).

## 3. Staging dry run

1. Create a staging project and restore the backup into it (schema, data, storage).
2. Apply the migrations:

   ```powershell
   npx supabase link --project-ref STAGING-REF
   ```

   ```powershell
   npx supabase db push
   ```

3. Set the function secret and deploy the function:

   ```powershell
   npx supabase secrets set REPORT_HASH_SALT=<same value as the Express REPORT_HASH_SALT>
   ```

   ```powershell
   npx supabase functions deploy report-bill --no-verify-jwt
   ```

   Reusing the Express salt keeps duplicate-report checks working across the switch. Optionally
   set `ALLOWED_ORIGINS` to the site's origin(s), comma-separated.
4. Build the frontend against staging (`frontend/.env.local` with the staging URL and anon key),
   `npm run build:publish`, and serve it.
5. Run the release checks (section 6) against staging.
6. Roll back staging with `supabase/rollback/20261128_pilot_down.sql`, confirm the old Express API
   works against it again, then push the migrations again. This proves the rollback before it is
   needed.

## 4. Rollback procedure

Use this if the switch fails.

1. Point the site back at the previous frontend build, and start the Express API again.
2. If **no bill has an amount with 3 decimals** and the schema needs undoing, run
   `supabase/rollback/20261128_pilot_down.sql` in the SQL Editor. It stops by itself when 3-decimal
   amounts exist.
3. Otherwise, or if anything looks wrong, restore the step 2 backup.
4. Bills posted after the switch keep their covered photos in `bill-photos`. The old stack shows them
   without a photo.
5. If step 5.6 already ran, the originals are under `quarantine/` in `bill-proofs`. Move them back
   only if the old stack must show them again; that also means unredacted photos are public again.

## 5. Production switch

1. Announce a short pause in posting. Browsing can continue.
2. Stop the Express API (no writes during the migration).
3. `npx supabase link --project-ref PROD-REF`, then `npx supabase db push`.
4. Set `REPORT_HASH_SALT` and deploy `report-bill` (as in 3.3).
5. Deploy the new frontend build (`VITE_DATA_SOURCE=remote`, production URL and anon key).
6. Invalidate old signed links to originals: dry run first, then apply.

   ```powershell
   node --env-file=supabase/.env.maintenance supabase/scripts/photo-maintenance.mjs quarantine-legacy
   ```

   ```powershell
   node --env-file=supabase/.env.maintenance supabase/scripts/photo-maintenance.mjs quarantine-legacy --apply
   ```

   Moving each file makes any link issued by the old API fail immediately. Files are kept under
   `quarantine/`; they are not deleted.
7. Run `inventory.sql` again and compare: same bill count, amounts ×10, policies and grants as
   expected.
8. Run the smoke checks in section 6 marked **(prod)**.
9. Owners of legacy bills see "add a covered photo" in My bills. Consider emailing them.
10. Only after the pilot runs cleanly: remove `backend/`, its workspace entry, `dev:legacy-api`,
    and any hosting for it. Retire the `swipes` and `payments` tables after archiving their rows.

## 6. Release checks

### Access rules (staging, with four browsers or accounts: visitor, owner A, owner B, admin)

- [ ] Visitor: Discover lists only open bills; the network tab shows no `requester_id`,
      `legacy_proof_path`, emails or report hashes.
- [ ] Visitor: requesting `/rest/v1/bills`, `/rest/v1/reports` or `/rest/v1/profiles` directly
      with the anon key returns a permission error.
- [ ] Visitor: no legacy original photo can be fetched; old signed links fail after 5.6.
- [ ] Owner B cannot open owner A's draft, paid or withdrawn bill, cannot edit it, and cannot sign
      its photo.
- [ ] Owner A cannot set `is_admin`, `status` or `photo_path` with a direct table update.
- [ ] Admin sees all bills (including taken-down ones) and their photos; owners list shows masked
      emails.
- [ ] A photo uploaded but never published is visible only to its uploader.

### Photos

- [ ] Covered regions are solid black in the downloaded JPEG (open it in an image viewer, zoom).
- [ ] The downloaded JPEG has no EXIF/GPS data (check with an EXIF viewer).
- [ ] Bill number and amount stay readable on a phone photo and a long receipt.
- [ ] Rotating keeps covers over the same details; a camera photo shot sideways opens upright.
- [ ] PDF, HEIC, GIF and files over 15 MB are refused with a clear message.
- [ ] "Cover more" adds covers to the covered copy; "Another photo" starts over.
- [ ] Replacing a photo: the new one needs covering and confirmation; the old file disappears from
      `bill-photos` (or within a day via `orphans`).
- [ ] Network tab during posting shows one upload, of the covered JPEG only.
- [ ] Missed details: report the bill as wrong, admin upholds, bill and photo disappear for
      visitors.

### Bills and reports

- [ ] Post, edit, mark paid, take down, publish again, in Arabic and English.
- [ ] Amounts `1.234`, `0.001`, `5000`, `١٢٫٥` are accepted and shown correctly; `5000.001`,
      `0`, `1.2345` are refused.
- [ ] Phone or national ID numbers in the short line or story are refused.
- [ ] Reports: paid, partly paid, wrong; a second identical report says "already sent"; the sixth
      in 10 minutes says "too many". Partial and wrong notify the owner.
- [ ] Admin: restore a paid claim, dismiss a partial one, uphold a wrong one (bill removed, owner
      notified), restore a removed bill (owner notified).
- [ ] Anonymous swipes: reload Discover; already swiped bills come after unseen ones.
- **(prod)** Post one test bill, report it, take it down, check the notification, then remove the
  test account's bill.

### Before collecting real bills

- [ ] Review the Jordanian Personal Data Protection Law (No. 24 of 2023) with someone qualified:
      lawful basis and consent wording, medical bills (sensitive data), storage outside Jordan
      (Supabase region), retention, and how people ask for deletion.
- [ ] Pick the Supabase region deliberately and record it.
- [ ] Decide the retention periods. The defaults in `photo-maintenance.mjs` are 30 days after a
      bill is paid or withdrawn, 90 days after the team removes it, and a day for unused uploads.
      Schedule `orphans` and `retention` (for example weekly).
- [ ] The bill number is public by design: visitors pay with it. Some billers use the owner's phone
      number as the bill number; the form says so. Decide whether that is acceptable for the pilot.

## Later (not part of this cutover)

- **OCR suggestions** (Google Cloud Vision): only after manual posting works, only on the covered
  copy, behind a small Edge Function with server-side credentials and quotas, and only after the
  privacy review above covers sending images to Google. It must never be required to post.
- PDF uploads and PDF redaction, automatic bill checks, fraud detection, payments, donor accounts.
