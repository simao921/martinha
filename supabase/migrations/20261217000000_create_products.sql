-- Produtos das lojas que a Marta adiciona no painel
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  store text not null default '' check (char_length(store) <= 60),
  kind text not null check (char_length(kind) between 1 and 30),
  style text not null default '' check (char_length(style) <= 30),
  colour text not null default '' check (colour = '' or colour ~ '^#[0-9a-fA-F]{6}$'),
  price numeric(10, 2) check (price is null or price >= 0),
  url text not null default '' check (url = '' or url ~* '^https://'),
  photo text not null default '' check (photo = '' or (photo like 'data:image/jpeg;base64,%' and char_length(photo) <= 200000)),
  model_url text not null default '' check (model_url = '' or model_url ~* '^https://')
);

alter table public.products enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can add products" on public.products;
create policy "Admins can add products"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.products to anon, authenticated;
grant insert, delete on public.products to authenticated;
