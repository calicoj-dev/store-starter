-- Step 7: payments.
-- Paste all this text in Supabase → SQL Editor → Run. It runs only once.

alter table public.orders add column paid_at timestamptz;
-- Something the owner must look at: a repeated payment, a different amount.
alter table public.orders add column notice text not null default '';

-- What the bank said about each attempt to pay. An order can have several: one declined and another approved.
create table public.payments (
  id          text primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  status      text not null check (status in ('pending', 'approved', 'declined', 'voided', 'error')),
  cents       bigint not null,
  method      text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index payments_by_order on public.payments (order_id);

revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
alter table public.payments enable row level security;
create policy "see payments" on public.payments for select to authenticated using ((select public.is_owner()));

-- When Wompi confirms a payment nobody is signed in. Your app identifies itself with a key only the server knows.
-- The key's fingerprint is kept here, not the key.
create table public.app_key (
  only_one     boolean primary key default true check (only_one),
  fingerprint  text not null check (fingerprint ~ '^[0-9a-f]{64}$')
);
revoke all on public.app_key from anon, authenticated;
grant select on public.app_key to authenticated;
alter table public.app_key enable row level security;
create policy "see the fingerprint" on public.app_key for select to authenticated using ((select public.is_owner()));

-- The owner connects Wompi. Without a fingerprint, it goes back to the practice bank.
create function public.connect_wompi(p_fingerprint text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'PERMISSION'; end if;
  if p_fingerprint is null then delete from public.app_key where only_one; return; end if;
  insert into public.app_key (fingerprint) values (p_fingerprint)
  on conflict (only_one) do update set fingerprint = excluded.fingerprint;
end;
$$;

-- What people pay with: the practice bank, or Wompi if the owner already connected it.
create function public.payment_mode() returns text
language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from public.app_key) then 'wompi' else 'practice' end;
$$;

-- Writes down what the bank said and, if it approved the exact amount, marks the order as paid.
-- Nobody can call it from outside: only the two doors below.
create function public.record_payment(p_payment text, p_reference text, p_cents bigint, p_status text, p_method text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v public.orders;
  known boolean;
begin
  select * into v from public.orders where reference = p_reference for update;
  if v.id is null then raise exception 'NOT_FOUND'; end if;
  known := exists (select 1 from public.payments where id = p_payment and status = p_status);

  -- The bank may tell us twice, or out of order: a “pending” that arrives late does not erase an “approved”.
  insert into public.payments as g (id, order_id, status, cents, method)
  values (p_payment, v.id, p_status, p_cents, left(coalesce(p_method, ''), 40))
  on conflict (id) do update set status = excluded.status, method = excluded.method, updated_at = now()
    where g.order_id = excluded.order_id and excluded.status <> 'pending' and g.status <> 'voided';
  if known then return v.status; end if;

  if p_status = 'approved' then
    if p_cents <> v.total::bigint * 100 then
      update public.orders set notice = 'The bank charged a different amount. Check the payment before sending.' where id = v.id;
    elsif v.status = 'pending' then
      update public.orders set status = 'paid', paid_at = now() where id = v.id;
    elsif v.status = 'cancelled' then
      update public.orders set notice = 'Someone paid an order that was already cancelled. Return the money or talk to the customer.' where id = v.id;
    elsif exists (select 1 from public.payments where order_id = v.id and status = 'approved' and id <> p_payment) then
      update public.orders set notice = 'This order was paid twice. Return one of the two payments.' where id = v.id;
    end if;
  elsif p_status = 'voided' and v.status <> 'pending' then
    update public.orders set notice = 'The payment was voided. Do not send this order without checking it.' where id = v.id;
  end if;
  return (select status from public.orders where id = v.id);
end;
$$;

-- Door 1: Wompi. It opens only for your app, with its key.
create function public.confirm_wompi(p_payment text, p_reference text, p_cents bigint, p_status text, p_method text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.app_key
    where fingerprint = encode(sha256(convert_to(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-app-key', ''), 'UTF8')), 'hex')
  ) then raise exception 'PERMISSION'; end if;
  return public.record_payment(p_payment, p_reference, p_cents, p_status, p_method);
end;
$$;

-- Door 2: the practice bank. It closes when you connect Wompi: otherwise anyone could pay for free.
create function public.pay_practice(p_order uuid, p_approve boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v public.orders;
begin
  if public.payment_mode() <> 'practice' then raise exception 'PERMISSION'; end if;
  select * into v from public.orders where id = p_order;
  if v.id is null then raise exception 'NOT_FOUND'; end if;
  if v.status <> 'pending' or v.expires_at <= now() then raise exception 'EXPIRED'; end if;
  return public.record_payment('practice-' || gen_random_uuid(), v.reference, v.total::bigint * 100,
    case when p_approve then 'approved' else 'declined' end, 'Practice');
end;
$$;

-- The customer sees how their payment is going: the status of the last attempt.
create function public.see_payment(p_order uuid) returns text
language sql stable security definer set search_path = '' as $$
  select status from public.payments where order_id = p_order order by created_at desc, id desc limit 1;
$$;

revoke execute on function public.record_payment(text, text, bigint, text, text) from public, anon, authenticated;
revoke execute on function public.connect_wompi(text) from public, anon;
grant execute on function public.connect_wompi(text) to authenticated;
grant execute on function public.payment_mode(), public.confirm_wompi(text, text, bigint, text, text),
  public.pay_practice(uuid, boolean), public.see_payment(uuid) to anon, authenticated;
