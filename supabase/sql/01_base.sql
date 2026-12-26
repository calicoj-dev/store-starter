-- Step 5: accounts, owner and products.
-- Paste all of this text in Supabase → SQL Editor → Run.
-- Run it only once. If it says "already exists", it is already created: carry on.

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null default '',
  is_owner    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- There can be only one owner.
create unique index only_one_owner on public.profiles (is_owner) where is_owner;

-- Permissions: signed-in people can read, and change only the name.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- Rules: each person sees and changes only their own profile.
alter table public.profiles enable row level security;
create policy "read my profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "edit my profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Every new account gets its profile. The first account is the owner's.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, is_owner)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    not exists (select 1 from public.profiles where is_owner)
  );
  return new;
end;
$$;

create trigger on_account_created after insert on auth.users
  for each row execute function public.create_profile();

-- Profiles for the accounts that already existed: the oldest one is the owner's.
insert into public.profiles (id, name, is_owner)
select id,
       coalesce(nullif(raw_user_meta_data ->> 'name', ''), split_part(coalesce(email, ''), '@', 1)),
       row_number() over (order by created_at, id) = 1
from auth.users;

-- Is the person asking the owner? The rules of the other tables use it.
create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and is_owner);
$$;

-- Does the app have an owner yet? The home page asks, to know if it shows the button to create the first account.
create function public.has_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where is_owner);
$$;
grant execute on function public.is_owner(), public.has_owner() to anon, authenticated;

-- Products. The price is in Colombian pesos, without cents.
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) between 2 and 60),
  description  text not null default '' check (length(description) <= 300),
  price        int not null check (price between 2000 and 20000000),
  photo        text not null default '' check (length(photo) <= 200),
  visible      boolean not null default true,
  created_at   timestamptz not null default now()
);

-- Permissions: everybody sees the visible products. Only the owner changes them.
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
alter table public.products enable row level security;
create policy "see products" on public.products for select to anon, authenticated using (visible or (select public.is_owner()));
create policy "create products" on public.products for insert to authenticated with check ((select public.is_owner()));
create policy "edit products" on public.products for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "delete products" on public.products for delete to authenticated using ((select public.is_owner()));

-- A public place for the product photos: JPG only, 2 MB at most. Only the owner uploads and deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 2097152, array['image/jpeg']);
create policy "see product photos" on storage.objects for select to authenticated
  using (bucket_id = 'products' and (select public.is_owner()));
create policy "upload product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select public.is_owner()));
create policy "delete product photos" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (select public.is_owner()));
