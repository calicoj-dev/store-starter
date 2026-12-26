-- Step 9: how many units are left.
-- Paste all this text in Supabase → SQL Editor → Run. It runs only once.

-- Empty means “no limit”.
alter table public.products add column stock int check (stock between 0 and 100000);

-- What is already held by orders that are still being paid.
create function public.units_held(p_product uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(l.quantity), 0)::int from public.lines l join public.orders p on p.id = l.order_id
  where l.product_id = p_product and p.status = 'pending' and (p.expires_at > now()
    or exists (select 1 from public.payments g where g.order_id = p.id and g.status = 'pending' and g.created_at > now() - interval '1 day'));
$$;

-- The store asks how many are left to sell. It does not return products without a limit.
create function public.available() returns table (product_id uuid, remaining int)
language sql stable security definer set search_path = '' as $$
  select id, greatest(stock - public.units_held(id), 0) from public.products where stock is not null and visible;
$$;

-- Placing an order holds the units. “for update” makes a line: if two people order
-- the last one at the same time, the second waits for the first and then sees there are none left.
create function public.hold_units() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  in_stock int;
begin
  select stock into in_stock from public.products where id = new.product_id for update;
  if in_stock is not null and in_stock - public.units_held(new.product_id) < new.quantity then raise exception 'SOLD_OUT'; end if;
  return new;
end;
$$;
create trigger on_order before insert on public.lines
  for each row execute function public.hold_units();

-- Once paid, the units leave the stock. If the payment came late and there are none left, the owner gets a notice.
create function public.take_units() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  l record;
  in_stock int;
begin
  for l in select product_id, name, quantity from public.lines where order_id = new.id and product_id is not null order by product_id loop
    select stock into in_stock from public.products where id = l.product_id for update;
    if in_stock < l.quantity then new.notice := left(trim(new.notice || ' There are not enough units of ' || l.name || '. Talk to the customer.'), 300); end if;
    update public.products set stock = greatest(stock - l.quantity, 0) where id = l.product_id and stock is not null;
  end loop;
  return new;
end;
$$;
create trigger on_paid before update of status on public.orders
  for each row when (old.status = 'pending' and new.status = 'paid') execute function public.take_units();

revoke execute on function public.units_held(uuid), public.hold_units(), public.take_units() from public, anon, authenticated;
grant execute on function public.available() to anon, authenticated;
