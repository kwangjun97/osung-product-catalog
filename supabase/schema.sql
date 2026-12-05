-- O SUNG RF VINA 공개 제품 카탈로그
-- Supabase SQL Editor에서 전체 실행하세요.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

create table if not exists public.import_history (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null,
  total_rows integer not null default 0,
  status text not null default 'completed',
  message text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  import_id uuid references public.import_history(id),
  row_no integer,
  category text not null default '',
  code text not null,
  color text,
  thickness numeric,
  release_force text,
  release_force_num numeric generated always as (
    case when trim(coalesce(release_force,'')) ~ '^-?[0-9]+([.][0-9]+)?$'
      then trim(release_force)::numeric else null end
  ) stored,
  release_tolerance text,
  residual_adhesion text,
  tack_force text,
  tack_force_num numeric generated always as (
    case when trim(coalesce(tack_force,'')) ~ '^-?[0-9]+([.][0-9]+)?$'
      then trim(tack_force)::numeric else null end
  ) stored,
  tack_tolerance text,
  characteristics text,
  details text,
  created_at timestamptz not null default now()
);

create extension if not exists pg_trgm;
create index if not exists products_category_idx on public.products(category);
create index if not exists products_code_idx on public.products using gin (code gin_trgm_ops);
create index if not exists products_color_idx on public.products(color);
create index if not exists products_thickness_idx on public.products(thickness);
create index if not exists products_release_num_idx on public.products(release_force_num);
create index if not exists products_tack_num_idx on public.products(tack_force_num);

alter table public.products enable row level security;
alter table public.import_history enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products" on public.products for select using (true);
drop policy if exists "Admins can read import history" on public.import_history;
create policy "Admins can read import history" on public.import_history for select using (public.is_catalog_admin());
drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record" on public.admin_users for select using (user_id = auth.uid());

-- Storage bucket for original Excel files (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-imports', 'product-imports', false, 52428800,
  array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel'])
on conflict (id) do update set public = false;

drop policy if exists "Catalog admins can upload source Excel" on storage.objects;
create policy "Catalog admins can upload source Excel" on storage.objects
for insert to authenticated with check (bucket_id = 'product-imports' and public.is_catalog_admin());

drop policy if exists "Catalog admins can read source Excel" on storage.objects;
create policy "Catalog admins can read source Excel" on storage.objects
for select to authenticated using (bucket_id = 'product-imports' and public.is_catalog_admin());

drop policy if exists "Catalog admins can delete source Excel" on storage.objects;
create policy "Catalog admins can delete source Excel" on storage.objects
for delete to authenticated using (bucket_id = 'product-imports' and public.is_catalog_admin());

create or replace function public.replace_products_from_excel(
  p_filename text,
  p_storage_path text,
  p_products jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_import_id uuid;
  v_count integer;
begin
  if not public.is_catalog_admin() then
    raise exception '관리자 권한이 없습니다.';
  end if;
  if jsonb_typeof(p_products) <> 'array' then
    raise exception '제품 데이터 형식이 올바르지 않습니다.';
  end if;
  v_count := jsonb_array_length(p_products);
  if v_count < 1 then
    raise exception '제품 데이터가 비어 있습니다.';
  end if;
  if v_count > 50000 then
    raise exception '한 번에 업로드할 수 있는 최대 제품 행 수는 50,000개입니다.';
  end if;

  insert into public.import_history(filename, storage_path, total_rows, status, created_by)
  values (p_filename, p_storage_path, v_count, 'completed', auth.uid())
  returning id into v_import_id;

  delete from public.products;

  insert into public.products (
    import_id,row_no,category,code,color,thickness,release_force,
    release_tolerance,residual_adhesion,tack_force,tack_tolerance,characteristics,details
  )
  select
    v_import_id,
    nullif(x->>'row_no','')::integer,
    coalesce(x->>'category',''),
    coalesce(x->>'code',''),
    nullif(x->>'color',''),
    nullif(x->>'thickness','')::numeric,
    nullif(x->>'release_force',''),
    nullif(x->>'release_tolerance',''),
    nullif(x->>'residual_adhesion',''),
    nullif(x->>'tack_force',''),
    nullif(x->>'tack_tolerance',''),
    nullif(x->>'characteristics',''),
    nullif(x->>'details','')
  from jsonb_array_elements(p_products) as x
  where coalesce(x->>'code','') <> '';

  return v_import_id;
end;
$$;

revoke all on function public.replace_products_from_excel(text,text,jsonb) from public, anon;
grant execute on function public.replace_products_from_excel(text,text,jsonb) to authenticated;

grant select on public.products to anon, authenticated;
grant select on public.import_history to authenticated;
grant select on public.admin_users to authenticated;
