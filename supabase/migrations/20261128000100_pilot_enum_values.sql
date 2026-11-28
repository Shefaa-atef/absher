-- Pilot cutover 2/5: new enum values. Kept in their own migration because Postgres only lets a
-- new enum value be used after the transaction that added it has committed.
--
--   withdrawn: the owner took their bill down themselves
--   removed:   notification telling an owner the team took their bill down
--
-- Old values (pending_review, funded, expired, approved) stay in the types: existing rows and the
-- rollback script still refer to them. Retire them only after checking nothing uses them.

alter type public.bill_status add value if not exists 'withdrawn';
alter type public.notification_kind add value if not exists 'removed';
