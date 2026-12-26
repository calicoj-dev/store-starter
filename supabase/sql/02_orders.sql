-- Step 6: orders.
-- Paste all this text in Supabase → SQL Editor → Run. It runs only once.

create table public.orders (
  -- The code in the customer's link. It is impossible to guess.
  id          uuid primary key default gen_random_uuid(),
  number      int generated always as identity (start with 101),
  -- With this reference the bank knows which order is being paid.
  reference   text not null unique default 'O-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)),
  total       int not null check (total > 0),
  status      text not null default 'pending' check (status in ('pending', 'paid', 'sent', 'delivered', 'cancelled')),
  name        text not null check (length(name) between 2 and 60),
  phone       text not null check (phone ~ '^[0-9]{7,15}$'),
  address     text not null check (length(address) between 5 and 160),
  note        text not null default '' check (length(note) <= 200),
  -- After this time the order can no longer be paid.
  expires_at  timestamptz not null default now() + interval '30 minutes',
  created_at  timestamptz not null default now()
);

-- What each order has. The name and the price are copied: if they change tomorrow, this order does not.
create table public.lines (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  name        text not null,
  price       int not null,
  quantity    int not null check (quantity between 1 and 20)
);
create index lines_by_order on public.lines (order_id);
create index lines_by_product on public.lines (product_id);

-- Permissions: only the owner reads the orders. They have names, phones and addresses.
revoke all on public.orders, public.lines from anon, authenticated;
grant select on public.orders, public.lines to authenticated;
alter table public.orders enable row level security;
alter table public.lines enable row level security;
create policy "see orders" on public.orders for select to authenticated using ((select public.is_owner()));
create policy "see lines" on public.lines for select to authenticated using ((select public.is_owner()));

-- The customer places the order. The phone sends which products they want and how many.
-- The prices come from the table. The total the customer saw is only for comparing.
create function public.create_order(p_lines jsonb, p_total int, p_name text, p_phone text, p_address text, p_note text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  sum bigint;
  asked int;
  found int;
  new_order uuid;
begin
  if length(trim(coalesce(p_name, ''))) not between 2 and 60 or length(digits) not between 7 and 15
    or length(trim(coalesce(p_address, ''))) not between 5 and 160 then raise exception 'DETAILS'; end if;
  if jsonb_typeof(p_lines) is distinct from 'object' then raise exception 'EMPTY'; end if;
  select count(*) into asked from jsonb_object_keys(p_lines);
  if asked not between 1 and 20 then raise exception 'EMPTY'; end if;

  -- A brake for anyone placing orders nonstop.
  if (select count(*) from public.orders where phone = digits and status = 'pending' and expires_at > now()) >= 5
    or (select count(*) from public.orders where status = 'pending' and expires_at > now()) >= 200 then raise exception 'TOO_MANY'; end if;

  select count(*), coalesce(sum(p.price::bigint * l.value::int), 0) into found, sum
  from jsonb_each_text(p_lines) l join public.products p on p.id = l.key::uuid and p.visible
  where l.value ~ '^([1-9]|1[0-9]|20)$';
  if found <> asked then raise exception 'PRODUCT'; end if;
  if sum > 100000000 then raise exception 'TOO_MANY'; end if;
  if sum is distinct from p_total then raise exception 'PRICE'; end if;

  insert into public.orders (total, name, phone, address, note)
  values (sum, trim(p_name), digits, trim(p_address), left(trim(coalesce(p_note, '')), 200))
  returning id into new_order;
  insert into public.lines (order_id, product_id, name, price, quantity)
  select new_order, p.id, p.name, p.price, l.value::int
  from jsonb_each_text(p_lines) l join public.products p on p.id = l.key::uuid order by p.id;
  return new_order;
end;
$$;

-- The customer sees their order with their link. Anyone with the link sees it: that is why it does not show the address or the phone.
create function public.see_order(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'number', p.number, 'reference', p.reference, 'total', p.total, 'status', p.status,
    'expires_at', p.expires_at, 'expired', p.expires_at <= now(),
    'lines', (select jsonb_agg(jsonb_build_object('name', l.name, 'price', l.price, 'quantity', l.quantity) order by l.id)
      from public.lines l where l.order_id = p.id))
  from public.orders p where p.id = p_id;
$$;

-- The owner moves the order. There is no step from “pending” to “paid”: only the bank says that.
create function public.move_order(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'PERMISSION'; end if;
  update public.orders set status = p_status
  where id = p_id and (status, p_status) in (('paid', 'sent'), ('sent', 'delivered'), ('pending', 'cancelled'));
  if not found then raise exception 'NOT_ALLOWED'; end if;
end;
$$;

revoke execute on function public.move_order(uuid, text) from public;
grant execute on function public.create_order(jsonb, int, text, text, text, text), public.see_order(uuid) to anon, authenticated;
grant execute on function public.move_order(uuid, text) to authenticated;
