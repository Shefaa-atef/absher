alter table public.bills
  add column reference text,
  add column bio text,
  add constraint bills_reference_check check (
    reference is null
    or (
      char_length(btrim(reference)) between 4 and 30
      and char_length(regexp_replace(reference, '[^0-9]', '', 'g')) >= 3
    )
  ),
  add constraint bills_bio_check check (
    bio is null or char_length(btrim(bio)) between 3 and 40
  );
