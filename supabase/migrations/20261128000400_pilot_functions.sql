-- Pilot cutover 5/5: every write and every privileged read goes through these functions.
--
-- They run as their owner (security definer), so each one checks the caller itself: signed in,
-- admin (from the database, never from the request), ownership, allowed status change and input.
-- Errors are raised with a stable code as the message ('bill.invalid.amount', ...), which the
-- frontend turns into Arabic or English text (frontend/src/data/errors.js).
--
--   anon + authenticated  get_bill
--   authenticated         my_bills, create_bill, update_bill, set_bill_status
--   admins                admin_bills, admin_reports, admin_resolve_report, admin_stats, admin_owners
--   service_role          submit_report (called by the report-bill Edge Function)

-- ---------------------------------------------------------------------------
-- Internal helpers (no client access)
-- ---------------------------------------------------------------------------
create or replace function public._require_user()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'auth.required';
  end if;
  return v_uid;
end;
$$;

create or replace function public._require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  if not public.is_admin() then
    raise exception 'auth.admin_only';
  end if;
  return v_uid;
end;
$$;

-- A bill as owners and admins see it: all publishable fields plus report details.
create or replace function public._bill_owner_json(p_bill public.bills)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_bill.id,
    'requester_id', p_bill.requester_id,
    'category', p_bill.category,
    'biller_name', p_bill.biller_name,
    'reference', p_bill.reference,
    'bio', p_bill.bio,
    'story', p_bill.story,
    'amount_fils', p_bill.amount_fils,
    'currency', p_bill.currency,
    'due_date', p_bill.due_date,
    'photo_path', p_bill.photo_path,
    'status', p_bill.status,
    'published_at', p_bill.published_at,
    'created_at', p_bill.created_at,
    'updated_at', p_bill.updated_at,
    'is_mine', coalesce(p_bill.requester_id = (select auth.uid()), false),
    'low_priority', exists (
      select 1 from public.reports r
      where r.bill_id = p_bill.id
        and r.type in ('paid', 'false')
        and (r.resolution is null or r.resolution = 'upheld')
    ),
    'reports_count', (select count(*) from public.reports r where r.bill_id = p_bill.id),
    'partial_reports', coalesce((
      select jsonb_agg(jsonb_build_object('note', r.note, 'created_at', r.created_at) order by r.created_at desc)
      from public.reports r
      where r.bill_id = p_bill.id and r.type = 'partial' and not r.resolved
    ), '[]'::jsonb)
  );
$$;

-- Checks the fields an owner submits and returns them with column names. Mirrors the frontend
-- checks in frontend/src/features/bills/billInput.js.
create or replace function public._clean_bill_input(p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_biller    text := btrim(coalesce(p ->> 'billerName', ''));
  v_reference text := btrim(coalesce(p ->> 'reference', ''));
  v_bio       text := btrim(coalesce(p ->> 'bio', ''));
  v_story     text := btrim(coalesce(p ->> 'story', ''));
  v_category  text := coalesce(nullif(p ->> 'category', ''), 'other');
  v_amount    text := p ->> 'amountFils';
  v_due       text := nullif(p ->> 'dueDate', '');
  v_due_date  date;
begin
  if char_length(v_biller) not between 2 and 120 then
    raise exception 'bill.invalid.biller';
  end if;

  if char_length(v_reference) not between 4 and 30
     or char_length(regexp_replace(v_reference, '[^0-9]', '', 'g')) < 3 then
    raise exception 'bill.invalid.reference';
  end if;

  if v_amount is null or v_amount !~ '^[0-9]{1,7}$' then
    raise exception 'bill.invalid.amount';
  end if;
  if v_amount::integer not between 1 and 5000000 then
    raise exception 'bill.invalid.amount';
  end if;

  if char_length(v_bio) not between 3 and 40 then
    raise exception 'bill.invalid.bio';
  end if;
  if char_length(v_story) > 1000 then
    raise exception 'bill.invalid.story';
  end if;
  if public.has_long_number(v_bio) or public.has_long_number(v_story) then
    raise exception 'bill.invalid.personal_number';
  end if;

  if not (v_category = any (enum_range(null::public.bill_category)::text[])) then
    raise exception 'bill.invalid.category';
  end if;

  if v_due is not null then
    if v_due !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'bill.invalid.due_date';
    end if;
    begin
      v_due_date := v_due::date;
    exception when others then
      raise exception 'bill.invalid.due_date';
    end;
  end if;

  return jsonb_build_object(
    'biller_name', v_biller,
    'reference', v_reference,
    'bio', v_bio,
    'story', nullif(v_story, ''),
    'category', v_category,
    'amount_fils', v_amount::integer,
    'due_date', v_due_date
  );
end;
$$;

-- The photo must be a JPEG the caller uploaded themselves, not used by another bill.
-- Someone else's upload counts as missing, so the answer doesn't reveal that it exists.
create or replace function public._check_photo(p_uid uuid, p_path text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_path is null or p_path !~ '^[0-9a-f-]{36}\.jpg$' then
    raise exception 'photo.invalid';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'bill-photos' and o.name = p_path and o.owner_id = p_uid::text
  ) then
    raise exception 'photo.missing';
  end if;
  if exists (select 1 from public.bills b where b.photo_path = p_path) then
    raise exception 'photo.in_use';
  end if;
end;
$$;

create or replace function public._mask_email(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_email is null or position('@' in p_email) = 0 then ''
    else left(split_part(p_email, '@', 1), 2) || '•••@' || split_part(p_email, '@', 2)
  end;
$$;

-- ---------------------------------------------------------------------------
-- Reading bills
-- ---------------------------------------------------------------------------

-- One bill: the owner and admins get the full view, everyone else the public view of an open bill.
-- Returns null when the caller may not see it.
create or replace function public.get_bill(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_bill public.bills;
begin
  select * into v_bill from public.bills where id = p_id;
  if not found then
    return null;
  end if;
  if v_bill.requester_id = (select auth.uid()) or public.is_admin() then
    return public._bill_owner_json(v_bill);
  end if;
  return (select to_jsonb(pb) from public.public_bills pb where pb.id = p_id);
end;
$$;

create or replace function public.my_bills()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_user();
begin
  return coalesce((
    select jsonb_agg(public._bill_owner_json(b) order by b.created_at desc)
    from public.bills b
    where b.requester_id = v_uid
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Owners: post, edit, publish, resolve
-- ---------------------------------------------------------------------------

-- Posts a bill and publishes it straight away. The owner has already covered personal details on
-- the photo and confirmed the result; there is no admin approval step.
create or replace function public.create_bill(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := public._require_user();
  v       jsonb := public._clean_bill_input(p);
  v_path  text := p ->> 'photoPath';
  v_bill  public.bills;
begin
  perform pg_advisory_xact_lock(hashtextextended('create_bill:' || v_uid::text, 0));
  if (select count(*) from public.bills b where b.requester_id = v_uid and b.created_at > now() - interval '1 day') >= 10 then
    raise exception 'bill.rate';
  end if;
  perform public._check_photo(v_uid, v_path);

  insert into public.bills (
    requester_id, biller_name, reference, bio, story, category, amount_fils, currency, due_date,
    photo_path, status, published_at
  )
  values (
    v_uid, v ->> 'biller_name', v ->> 'reference', v ->> 'bio', v ->> 'story',
    (v ->> 'category')::public.bill_category, (v ->> 'amount_fils')::integer, 'JOD', (v ->> 'due_date')::date,
    v_path, 'open', now()
  )
  returning * into v_bill;

  return public._bill_owner_json(v_bill);
end;
$$;

-- Owners correct their bill (for example after a partial payment). Saving closes open "partly paid"
-- reports. A new photo replaces the old one; the response names the old file so the browser can
-- delete it. With "publish": true a draft or withdrawn bill goes live (it needs a photo).
-- Bills taken down by the team or marked paid can't be edited.
create or replace function public.update_bill(p_id uuid, p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := public._require_user();
  v          jsonb;
  v_bill     public.bills;
  v_old_path text;
  v_new_path text := nullif(p ->> 'photoPath', '');
  v_publish  boolean := coalesce((p ->> 'publish')::boolean, false);
begin
  select * into v_bill from public.bills where id = p_id and requester_id = v_uid for update;
  if not found then
    raise exception 'bill.not_found';
  end if;
  if v_bill.status::text not in ('draft', 'open', 'withdrawn') then
    raise exception 'bill.locked';
  end if;

  v := public._clean_bill_input(p);
  v_old_path := v_bill.photo_path;
  if v_new_path is not null and v_new_path is distinct from v_old_path then
    perform public._check_photo(v_uid, v_new_path);
  else
    v_new_path := v_old_path;
  end if;
  if v_publish and v_new_path is null then
    raise exception 'photo.required';
  end if;

  update public.bills
  set biller_name  = v ->> 'biller_name',
      reference    = v ->> 'reference',
      bio          = v ->> 'bio',
      story        = v ->> 'story',
      category     = (v ->> 'category')::public.bill_category,
      amount_fils  = (v ->> 'amount_fils')::integer,
      due_date     = (v ->> 'due_date')::date,
      photo_path   = v_new_path,
      status       = case when v_publish then 'open'::public.bill_status else status end,
      published_at = case when v_publish then coalesce(published_at, now()) else published_at end
  where id = p_id
  returning * into v_bill;

  update public.reports
  set resolved = true, resolution = 'dismissed'
  where bill_id = p_id and type = 'partial' and not resolved;

  return jsonb_build_object(
    'bill', public._bill_owner_json(v_bill),
    'replaced_photo_path', case when v_old_path is distinct from v_new_path then v_old_path end
  );
end;
$$;

-- Status changes, with the allowed moves written out:
--   owner: draft -> open, open -> paid, open -> withdrawn, withdrawn -> open, paid -> open
--          (going live needs a photo; a bill taken down by the team stays down)
--   admin: open -> rejected (take down), rejected -> open (restore), open <-> paid,
--          draft / withdrawn / paid -> rejected
-- Reports never change a status by themselves.
create or replace function public.set_bill_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := public._require_user();
  v_admin   boolean := public.is_admin();
  v_bill    public.bills;
  v_from    text;
  v_move    text;
  v_allowed boolean := false;
begin
  if p_status is null or p_status not in ('open', 'paid', 'withdrawn', 'rejected') then
    raise exception 'status.invalid';
  end if;

  select * into v_bill from public.bills where id = p_id for update;
  if not found or (v_bill.requester_id <> v_uid and not v_admin) then
    raise exception 'bill.not_found';
  end if;

  v_from := v_bill.status::text;
  v_move := v_from || '>' || p_status;

  if v_bill.requester_id = v_uid
     and v_move = any (array['draft>open', 'open>paid', 'open>withdrawn', 'withdrawn>open', 'paid>open']) then
    if p_status = 'open' and v_bill.photo_path is null then
      raise exception 'photo.required';
    end if;
    v_allowed := true;
  end if;

  if not v_allowed and v_admin
     and v_move = any (array['open>rejected', 'rejected>open', 'open>paid', 'paid>open',
                             'draft>rejected', 'withdrawn>rejected', 'paid>rejected']) then
    v_allowed := true;
  end if;

  if not v_allowed then
    raise exception 'status.not_allowed';
  end if;

  update public.bills
  set status = p_status::public.bill_status,
      published_at = case when p_status = 'open' then coalesce(published_at, now()) else published_at end
  where id = p_id
  returning * into v_bill;

  -- Owners hear about the team's decisions on their bill.
  if v_bill.requester_id <> v_uid then
    if p_status = 'rejected' then
      insert into public.notifications (user_id, bill_id, kind) values (v_bill.requester_id, p_id, 'removed');
    elsif p_status = 'open' and v_from = 'rejected' then
      insert into public.notifications (user_id, bill_id, kind) values (v_bill.requester_id, p_id, 'approved');
    end if;
  end if;

  return public._bill_owner_json(v_bill);
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports (anonymous, through the report-bill Edge Function)
-- ---------------------------------------------------------------------------

-- The Edge Function hashes the browser id and IP with a secret salt, so raw values never reach the
-- database. Each browser can send each report type once per bill; browsers and IPs are rate limited.
-- Browser ids can be reset and IPs shared, so these limits slow abuse down rather than prove identity.
create or replace function public.submit_report(
  p_bill_id uuid,
  p_type text,
  p_note text,
  p_reporter_key text,
  p_ip_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bill   public.bills;
  v_note   text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
  v_window interval := interval '10 minutes';
begin
  if p_type is null or p_type not in ('paid', 'partial', 'false') then
    raise exception 'report.invalid_type';
  end if;
  if coalesce(p_reporter_key, '') !~ '^[0-9a-f]{64}$' or coalesce(p_ip_key, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'report.invalid_key';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('report:' || p_reporter_key, 0));

  select * into v_bill from public.bills where id = p_bill_id;
  if not found or v_bill.status <> 'open' then
    return jsonb_build_object('result', 'not_found');
  end if;

  if exists (
    select 1 from public.reports r
    where r.bill_id = p_bill_id and r.type = p_type::public.report_type and r.reporter_key = p_reporter_key
  ) then
    return jsonb_build_object('result', 'duplicate');
  end if;

  if (select count(*) from public.reports r where r.reporter_key = p_reporter_key and r.created_at > now() - v_window) >= 5
     or (select count(*) from public.reports r where r.ip_key = p_ip_key and r.created_at > now() - v_window) >= 20 then
    return jsonb_build_object('result', 'rate', 'max', 5, 'windowMinutes', 10);
  end if;

  begin
    insert into public.reports (bill_id, type, note, reporter_key, ip_key)
    values (p_bill_id, p_type::public.report_type, v_note, p_reporter_key, p_ip_key);
  exception when unique_violation then
    return jsonb_build_object('result', 'duplicate');
  end;

  -- "Partly paid" and "wrong information" ask the owner to check their bill.
  if p_type in ('partial', 'false') then
    insert into public.notifications (user_id, bill_id, kind)
    values (v_bill.requester_id, p_bill_id, p_type::public.notification_kind);
  end if;

  return jsonb_build_object('result', 'ok');
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create or replace function public.admin_bills()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._require_admin();
  return coalesce((
    select jsonb_agg(public._bill_owner_json(x.b) order by (x.b).created_at desc)
    from (select b from public.bills b order by b.created_at desc limit 500) x
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_reports(p_show text default 'open')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._require_admin();
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'bill_id', r.bill_id,
        'type', r.type,
        'note', r.note,
        'resolved', r.resolved,
        'resolution', r.resolution,
        'created_at', r.created_at,
        'bill', public._bill_owner_json(b)
      )
      order by r.created_at desc
    )
    from (
      select * from public.reports
      where p_show = 'all' or not resolved
      order by created_at desc
      limit 200
    ) r
    join public.bills b on b.id = r.bill_id
  ), '[]'::jsonb);
end;
$$;

-- Closes a report. "Partly paid" reports can only be dismissed (the owner updates the amount).
-- Upholding a "wrong information" report takes the bill down and tells the owner.
create or replace function public.admin_resolve_report(p_id uuid, p_resolution text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report public.reports;
  v_owner  uuid;
begin
  perform public._require_admin();
  if p_resolution is null or p_resolution not in ('restored', 'upheld', 'dismissed') then
    raise exception 'report.invalid_resolution';
  end if;

  select * into v_report from public.reports where id = p_id for update;
  if not found then
    raise exception 'report.not_found';
  end if;
  if v_report.resolved then
    raise exception 'report.already_resolved';
  end if;
  if v_report.type = 'partial' and p_resolution <> 'dismissed' then
    raise exception 'report.invalid_resolution';
  end if;

  update public.reports
  set resolved = true, resolution = p_resolution::public.report_resolution
  where id = p_id;

  if p_resolution = 'upheld' and v_report.type = 'false' then
    update public.bills set status = 'rejected'
    where id = v_report.bill_id and status <> 'rejected'
    returning requester_id into v_owner;
    if v_owner is not null then
      insert into public.notifications (user_id, bill_id, kind) values (v_owner, v_report.bill_id, 'removed');
    end if;
  end if;

  return jsonb_build_object(
    'id', v_report.id,
    'bill_id', v_report.bill_id,
    'type', v_report.type,
    'resolved', true,
    'resolution', p_resolution
  );
end;
$$;

create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._require_admin();
  return jsonb_build_object(
    'open', (select count(*) from public.bills where status = 'open'),
    'drafts', (select count(*) from public.bills where status = 'draft'),
    'taken_down', (select count(*) from public.bills where status = 'rejected'),
    'low_priority', (select count(*) from public.public_bills where low_priority),
    'open_reports', (select count(*) from public.reports where not resolved),
    'owners', (select count(distinct requester_id) from public.bills),
    'open_amount_fils', (select coalesce(sum(amount_fils), 0) from public.bills where status = 'open'),
    'by_category', coalesce((
      select jsonb_object_agg(c.category, c.n)
      from (select category, count(*) as n from public.bills where status = 'open' group by category) c
    ), '{}'::jsonb)
  );
end;
$$;

-- Bill owners with their bill counts. Emails are masked: admins don't need the full address here.
create or replace function public.admin_owners()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._require_admin();
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'display_name', p.display_name,
        'city', p.city,
        'created_at', p.created_at,
        'email', public._mask_email(u.email),
        'bills_count', c.n
      )
      order by p.created_at desc
    )
    from (select requester_id, count(*) as n from public.bills group by requester_id) c
    join public.profiles p on p.id = c.requester_id
    left join auth.users u on u.id = p.id
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
revoke execute on function public._require_user() from public, anon, authenticated;
revoke execute on function public._require_admin() from public, anon, authenticated;
revoke execute on function public._bill_owner_json(public.bills) from public, anon, authenticated;
revoke execute on function public._clean_bill_input(jsonb) from public, anon, authenticated;
revoke execute on function public._check_photo(uuid, text) from public, anon, authenticated;
revoke execute on function public._mask_email(text) from public, anon, authenticated;

revoke execute on function public.get_bill(uuid) from public;
revoke execute on function public.my_bills() from public, anon;
revoke execute on function public.create_bill(jsonb) from public, anon;
revoke execute on function public.update_bill(uuid, jsonb) from public, anon;
revoke execute on function public.set_bill_status(uuid, text) from public, anon;
revoke execute on function public.submit_report(uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.admin_bills() from public, anon;
revoke execute on function public.admin_reports(text) from public, anon;
revoke execute on function public.admin_resolve_report(uuid, text) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.admin_owners() from public, anon;

grant execute on function public.get_bill(uuid) to anon, authenticated;
grant execute on function public.my_bills() to authenticated;
grant execute on function public.create_bill(jsonb) to authenticated;
grant execute on function public.update_bill(uuid, jsonb) to authenticated;
grant execute on function public.set_bill_status(uuid, text) to authenticated;
grant execute on function public.submit_report(uuid, text, text, text, text) to service_role;
grant execute on function public.admin_bills() to authenticated;
grant execute on function public.admin_reports(text) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_owners() to authenticated;
