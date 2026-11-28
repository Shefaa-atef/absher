-- Pilot cutover 1/5: JOD amounts in fils (1 JOD = 1000 fils), so 1.234 JOD is stored exactly.
--
-- Bills were stored in cents (1/100). Only JOD bills are converted (cents x 10). The migration stops
-- if any bill uses another currency, so nothing is converted silently: fix or archive those rows
-- first (docs/CUTOVER.md, "Inventory"). The payments placeholder table is retired and left as it is.

do $$
declare
  other_currency int;
  too_large int;
begin
  select count(*) into other_currency from public.bills where currency <> 'JOD';
  if other_currency > 0 then
    raise exception 'Found % bill(s) not in JOD. Fix or archive them before this migration (docs/CUTOVER.md).', other_currency;
  end if;

  select count(*) into too_large from public.bills where amount_cents > 500000;
  if too_large > 0 then
    raise exception 'Found % bill(s) above 5,000 JOD. Review them before this migration (docs/CUTOVER.md).', too_large;
  end if;
end;
$$;

alter table public.bills add column amount_fils integer;

update public.bills set amount_fils = amount_cents * 10;

alter table public.bills
  alter column amount_fils set not null,
  add constraint bills_amount_fils_check check (amount_fils between 1 and 5000000),
  drop column amount_cents,
  alter column currency set default 'JOD',
  add constraint bills_currency_jod check (currency = 'JOD');
