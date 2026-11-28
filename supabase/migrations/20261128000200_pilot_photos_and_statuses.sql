-- Pilot cutover 3/5: owner-confirmed redacted photos, and no admin approval step.
--
-- * photo_path points to the owner's redacted, re-encoded JPEG in the private 'bill-photos' bucket.
--   Originals are never uploaded. A bill is public as soon as its owner publishes it.
-- * The old proof columns point to ORIGINAL photos in 'bill-proofs'. They are renamed to make that
--   obvious, kept for the record, and never exposed again (no client grants, no signed links).
--   Legacy bills show no photo until their owner adds and confirms a redacted one.
-- * Bills waiting for the old review were never public: they become private drafts. Bills sent back
--   in review become drafts too. Bills hidden after an upheld "wrong information" report stay hidden.

alter table public.bills rename column proof_path to legacy_proof_path;
alter table public.bills rename column proof_kind to legacy_proof_kind;

alter table public.bills
  add column photo_path text,
  add column published_at timestamptz,
  add constraint bills_photo_path_unique unique (photo_path),
  -- "<random uuid>.jpg". The name says nothing about the owner, because it appears in public
  -- links; ownership is checked through storage.objects.owner_id instead.
  add constraint bills_photo_path_check check (photo_path is null or photo_path ~ '^[0-9a-f-]{36}\.jpg$');

update public.bills set published_at = created_at where status = 'open';

update public.bills set status = 'draft' where status = 'pending_review';

update public.bills b
set status = 'draft'
where b.status = 'rejected'
  and not exists (
    select 1 from public.reports r
    where r.bill_id = b.id and r.type = 'false' and r.resolution = 'upheld'
  );

-- Personal details don't belong in the short line or the story. Long digit runs (phone numbers,
-- national ID numbers) are refused for new and edited bills; existing rows are not re-checked.
-- Arabic-Indic digits count too, and spaces, dots or dashes between digits don't break a run.
-- Mirrors hasLongNumber() in frontend/src/features/bills/billInput.js.
create or replace function public.has_long_number(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    regexp_replace(
      translate(p_text, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'),
      '(?<=[0-9])[\s.-]+(?=[0-9])', '', 'g'
    ) ~ '[0-9]{9,}',
    false
  );
$$;

alter table public.bills
  add constraint bills_bio_no_numbers check (not public.has_long_number(bio)) not valid,
  add constraint bills_story_no_numbers check (not public.has_long_number(story)) not valid;

alter table public.profiles
  add constraint profiles_display_name_length check (char_length(display_name) <= 80) not valid,
  add constraint profiles_city_length check (char_length(city) <= 100) not valid;

create index bills_requester_created_idx on public.bills (requester_id, created_at desc);
