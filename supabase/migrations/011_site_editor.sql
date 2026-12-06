-- ============================================================================
-- 011_site_editor.sql
-- Visual Page Editor schema, RLS, Storage bucket, and SECURITY DEFINER RPCs
-- (Follows 010_unified_consolium_admin.sql as the next free migration number)
-- ============================================================================

-- 1. Tables
create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  slug text not null,
  title text,
  published_version_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create index if not exists idx_site_pages_tenant_slug
  on public.site_pages(tenant_id, slug);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_site_pages_updated_at') then
    create trigger trg_site_pages_updated_at
      before update on public.site_pages
      for each row execute function public.set_updated_at();
  end if;
end $$;

create table if not exists public.site_page_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.site_pages(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  version_no int not null,
  status text not null check (status in ('draft', 'published', 'archived')),
  document jsonb not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_id, version_no),
  constraint chk_site_page_versions_doc_object
    check (jsonb_typeof(document) = 'object'),
  constraint chk_site_page_versions_doc_schema
    check ((document->>'schema') = '1'),
  constraint chk_site_page_versions_doc_size
    check (octet_length(document::text) <= 1048576)
);

create unique index if not exists idx_site_page_versions_one_draft
  on public.site_page_versions(page_id)
  where (status = 'draft');

create index if not exists idx_site_page_versions_page_status
  on public.site_page_versions(page_id, status, version_no desc);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_site_page_versions_updated_at') then
    create trigger trg_site_page_versions_updated_at
      before update on public.site_page_versions
      for each row execute function public.set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fk_site_pages_published_version'
  ) then
    alter table public.site_pages
      add constraint fk_site_pages_published_version
      foreign key (published_version_id)
      references public.site_page_versions(id)
      on delete set null;
  end if;
end $$;

create table if not exists public.site_assets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  storage_path text not null,
  mime text,
  bytes int,
  width int,
  height int,
  alt text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_assets_tenant_created
  on public.site_assets(tenant_id, created_at desc);

-- 2. Seed `home` row for every existing tenant (without any version)
insert into public.site_pages (tenant_id, slug, title)
select id, 'home', 'Home Page'
from public.tenants
on conflict (tenant_id, slug) do nothing;

-- 3. Row Level Security (Admin-only direct table access; public reads via RPC only)
alter table public.site_pages enable row level security;
alter table public.site_page_versions enable row level security;
alter table public.site_assets enable row level security;

drop policy if exists "admin_all_site_pages" on public.site_pages;
create policy "admin_all_site_pages"
  on public.site_pages
  for all
  to authenticated
  using (public.is_tenant_admin(tenant_id))
  with check (public.is_tenant_admin(tenant_id));

drop policy if exists "admin_all_site_page_versions" on public.site_page_versions;
create policy "admin_all_site_page_versions"
  on public.site_page_versions
  for all
  to authenticated
  using (public.is_tenant_admin(tenant_id))
  with check (public.is_tenant_admin(tenant_id));

drop policy if exists "admin_all_site_assets" on public.site_assets;
create policy "admin_all_site_assets"
  on public.site_assets
  for all
  to authenticated
  using (public.is_tenant_admin(tenant_id))
  with check (public.is_tenant_admin(tenant_id));

-- 4. Storage Bucket `site-assets` (5 MB limit, no SVG)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  5242880,
  array['image/webp', 'image/png', 'image/jpeg', 'image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg', 'image/avif'];

drop policy if exists "public_read_site_assets_objects" on storage.objects;
create policy "public_read_site_assets_objects"
  on storage.objects
  for select
  using (bucket_id = 'site-assets');

drop policy if exists "admin_insert_site_assets_objects" on storage.objects;
create policy "admin_insert_site_assets_objects"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_admin(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "admin_update_site_assets_objects" on storage.objects;
create policy "admin_update_site_assets_objects"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_admin(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_admin(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "admin_delete_site_assets_objects" on storage.objects;
create policy "admin_delete_site_assets_objects"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_admin(((storage.foldername(name))[1])::uuid)
  );

-- 5. SECURITY DEFINER RPCs
create or replace function public.get_public_site_page(
  p_tenant_id uuid,
  p_slug text
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select v.document
  from public.site_pages p
  join public.site_page_versions v on v.id = p.published_version_id
  where p.tenant_id = p_tenant_id
    and p.slug = p_slug
    and v.status = 'published'
  limit 1;
$$;

create or replace function public.admin_get_site_draft(
  p_page_id uuid
)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
  v_draft public.site_page_versions%rowtype;
  v_seed_doc jsonb;
begin
  select * into v_page
  from public.site_pages
  where id = p_page_id
  for update;

  if v_page.id is null then
    raise exception 'Page not found';
  end if;

  if not public.is_tenant_admin(v_page.tenant_id) then
    raise exception 'Forbidden';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id
    and status = 'draft'
  for update;

  if v_draft.id is not null then
    return v_draft;
  end if;

  if v_page.published_version_id is not null then
    select document into v_seed_doc
    from public.site_page_versions
    where id = v_page.published_version_id;
  end if;

  if v_seed_doc is null then
    v_seed_doc := '{"schema":1,"sections":[]}'::jsonb;
  end if;

  insert into public.site_page_versions (
    page_id,
    tenant_id,
    version_no,
    status,
    document,
    created_by
  )
  values (
    v_page.id,
    v_page.tenant_id,
    0,
    'draft',
    v_seed_doc,
    auth.uid()
  )
  returning * into v_draft;

  return v_draft;
end;
$$;

create or replace function public.admin_save_site_draft(
  p_page_id uuid,
  p_document jsonb,
  p_expected_version_id uuid
)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
  v_draft public.site_page_versions%rowtype;
  v_updated public.site_page_versions%rowtype;
begin
  select * into v_page
  from public.site_pages
  where id = p_page_id
  for update;

  if v_page.id is null then
    raise exception 'Page not found';
  end if;

  if not public.is_tenant_admin(v_page.tenant_id) then
    raise exception 'Forbidden';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id
    and status = 'draft'
  for update;

  if v_draft.id is null then
    raise exception 'DRAFT_CONFLICT';
  end if;

  if p_expected_version_id is null or v_draft.id <> p_expected_version_id then
    raise exception 'DRAFT_CONFLICT';
  end if;

  update public.site_page_versions
  set id = gen_random_uuid(),
      document = p_document,
      created_by = auth.uid(),
      updated_at = now()
  where id = v_draft.id
  returning * into v_updated;

  return v_updated;
end;
$$;

create or replace function public.admin_publish_site_draft(
  p_page_id uuid,
  p_note text default null
)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
  v_draft public.site_page_versions%rowtype;
  v_next_no int;
  v_published public.site_page_versions%rowtype;
  v_clean_note text;
begin
  select * into v_page
  from public.site_pages
  where id = p_page_id
  for update;

  if v_page.id is null then
    raise exception 'Page not found';
  end if;

  if not public.is_tenant_admin(v_page.tenant_id) then
    raise exception 'Forbidden';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id
    and status = 'draft'
  for update;

  if v_draft.id is null then
    raise exception 'No draft found for page';
  end if;

  update public.site_page_versions
  set status = 'archived'
  where page_id = p_page_id
    and status = 'published';

  select coalesce(max(version_no), 0) + 1
  into v_next_no
  from public.site_page_versions
  where page_id = p_page_id
    and status in ('published', 'archived');

  v_clean_note := nullif(left(trim(coalesce(p_note, '')), 200), '');

  insert into public.site_page_versions (
    page_id,
    tenant_id,
    version_no,
    status,
    document,
    note,
    created_by
  )
  values (
    v_page.id,
    v_page.tenant_id,
    v_next_no,
    'published',
    v_draft.document,
    v_clean_note,
    auth.uid()
  )
  returning * into v_published;

  update public.site_pages
  set published_version_id = v_published.id,
      updated_at = now()
  where id = v_page.id;

  -- Keep only the newest 50 published/archived versions per page
  delete from public.site_page_versions
  where page_id = v_page.id
    and status in ('published', 'archived')
    and id <> v_published.id
    and id not in (
      select id
      from public.site_page_versions
      where page_id = v_page.id
        and status in ('published', 'archived')
      order by version_no desc
      limit 50
    );

  insert into public.system_events (tenant_id, actor_id, event_type, payload_json)
  values (
    v_page.tenant_id,
    auth.uid(),
    'site_page.published',
    jsonb_build_object(
      'page_id', v_page.id,
      'slug', v_page.slug,
      'version_id', v_published.id,
      'version_no', v_published.version_no
    )
  );

  perform public.bump_tenant_snapshot_revision(v_page.tenant_id);

  return v_published;
end;
$$;

create or replace function public.admin_restore_site_version(
  p_version_id uuid
)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target public.site_page_versions%rowtype;
  v_draft public.site_page_versions%rowtype;
begin
  select * into v_target
  from public.site_page_versions
  where id = p_version_id;

  if v_target.id is null then
    raise exception 'Version not found';
  end if;

  if not public.is_tenant_admin(v_target.tenant_id) then
    raise exception 'Forbidden';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = v_target.page_id
    and status = 'draft'
  for update;

  if v_draft.id is not null then
    update public.site_page_versions
    set id = gen_random_uuid(),
        document = v_target.document,
        created_by = auth.uid(),
        updated_at = now()
    where id = v_draft.id
    returning * into v_draft;
  else
    insert into public.site_page_versions (
      page_id,
      tenant_id,
      version_no,
      status,
      document,
      created_by
    )
    values (
      v_target.page_id,
      v_target.tenant_id,
      0,
      'draft',
      v_target.document,
      auth.uid()
    )
    returning * into v_draft;
  end if;

  insert into public.system_events (tenant_id, actor_id, event_type, payload_json)
  values (
    v_target.tenant_id,
    auth.uid(),
    'site_page.restored',
    jsonb_build_object(
      'page_id', v_target.page_id,
      'restored_version_id', v_target.id,
      'restored_version_no', v_target.version_no
    )
  );

  return v_draft;
end;
$$;

create or replace function public.admin_delete_site_asset(
  p_asset_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset public.site_assets%rowtype;
  v_in_use boolean;
begin
  select * into v_asset
  from public.site_assets
  where id = p_asset_id;

  if v_asset.id is null then
    raise exception 'Asset not found';
  end if;

  if not public.is_tenant_admin(v_asset.tenant_id) then
    raise exception 'Forbidden';
  end if;

  select exists (
    select 1
    from public.site_page_versions v
    where v.tenant_id = v_asset.tenant_id
      and v.status in ('draft', 'published')
      and (
        position(v_asset.id::text in v.document::text) > 0
        or position(v_asset.storage_path in v.document::text) > 0
      )
  ) into v_in_use;

  if v_in_use then
    raise exception 'ASSET_IN_USE: Asset is referenced by a draft or published page';
  end if;

  delete from public.site_assets
  where id = v_asset.id;

  begin
    delete from storage.objects
    where bucket_id = 'site-assets'
      and name = v_asset.storage_path;
  exception when others then
    -- Hosted Supabase protects storage.objects from direct SQL delete; client removes via Storage API.
    null;
  end;
end;
$$;

-- 6. Explicit Revoke / Grant Permissions
revoke all on function public.get_public_site_page(uuid, text) from public;
grant execute on function public.get_public_site_page(uuid, text) to anon, authenticated;

revoke all on function public.admin_get_site_draft(uuid) from public;
grant execute on function public.admin_get_site_draft(uuid) to authenticated;

revoke all on function public.admin_save_site_draft(uuid, jsonb, uuid) from public;
grant execute on function public.admin_save_site_draft(uuid, jsonb, uuid) to authenticated;

revoke all on function public.admin_publish_site_draft(uuid, text) from public;
grant execute on function public.admin_publish_site_draft(uuid, text) to authenticated;

revoke all on function public.admin_restore_site_version(uuid) from public;
grant execute on function public.admin_restore_site_version(uuid) to authenticated;

revoke all on function public.admin_delete_site_asset(uuid) from public;
grant execute on function public.admin_delete_site_asset(uuid) to authenticated;
