-- ============================================================================
-- 013_site_editor_super_admin.sql
-- Restrict Visual Site Editor writes, drafts, assets, and publishing
-- strictly to active Super Admin accounts (`role_key = 'super_admin'`).
-- ============================================================================

create or replace function public.is_super_admin(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.tenant_id = p_tenant_id
      and p.is_active = true
      and p.role_key = 'super_admin'
  );
$$;

revoke all on function public.is_super_admin(uuid) from public;
grant execute on function public.is_super_admin(uuid) to authenticated;

-- Tighten RLS policies on site editor tables
drop policy if exists "admin_manage_site_pages" on public.site_pages;
create policy "super_admin_manage_site_pages" on public.site_pages
  for all
  using (public.is_super_admin(tenant_id))
  with check (public.is_super_admin(tenant_id));

drop policy if exists "admin_manage_site_page_versions" on public.site_page_versions;
create policy "super_admin_manage_site_page_versions" on public.site_page_versions
  for all
  using (public.is_super_admin(tenant_id))
  with check (public.is_super_admin(tenant_id));

drop policy if exists "admin_manage_site_assets" on public.site_assets;
create policy "super_admin_manage_site_assets" on public.site_assets
  for all
  using (public.is_super_admin(tenant_id))
  with check (public.is_super_admin(tenant_id));

drop policy if exists "admin_insert_site_assets_storage" on storage.objects;
create policy "super_admin_insert_site_assets_storage" on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-assets'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_active = true
        and p.role_key = 'super_admin'
        and (storage.foldername(name))[1] = p.tenant_id::text
    )
  );

drop policy if exists "admin_delete_site_assets_storage" on storage.objects;
create policy "super_admin_delete_site_assets_storage" on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-assets'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_active = true
        and p.role_key = 'super_admin'
        and (storage.foldername(name))[1] = p.tenant_id::text
    )
  );

-- Lock SECURITY DEFINER editor RPCs to super_admin only
create or replace function public.admin_get_site_draft(p_page_id uuid)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
  v_draft public.site_page_versions%rowtype;
  v_pub public.site_page_versions%rowtype;
begin
  select * into v_page from public.site_pages where id = p_page_id;
  if v_page.id is null then
    raise exception 'Page not found';
  end if;
  if not public.is_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id and status = 'draft'
  limit 1;

  if v_draft.id is not null then
    return v_draft;
  end if;

  if v_page.published_version_id is not null then
    select * into v_pub
    from public.site_page_versions
    where id = v_page.published_version_id;
  end if;

  insert into public.site_page_versions (
    page_id, tenant_id, version_no, status, document, created_by
  )
  values (
    v_page.id,
    v_page.tenant_id,
    0,
    'draft',
    coalesce(v_pub.document, '{"schema":1,"sections":[]}'::jsonb),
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
begin
  select * into v_page from public.site_pages where id = p_page_id;
  if v_page.id is null then
    raise exception 'Page not found';
  end if;
  if not public.is_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id and status = 'draft'
  for update;

  if v_draft.id is null then
    raise exception 'DRAFT_CONFLICT: Draft row missing';
  end if;

  if v_draft.id <> p_expected_version_id then
    raise exception 'DRAFT_CONFLICT: Draft was updated by another session';
  end if;

  update public.site_page_versions
  set document = p_document,
      updated_at = now()
  where id = v_draft.id
  returning * into v_draft;

  return v_draft;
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
  v_next_ver int;
  v_published public.site_page_versions%rowtype;
begin
  select * into v_page from public.site_pages where id = p_page_id for update;
  if v_page.id is null then
    raise exception 'Page not found';
  end if;
  if not public.is_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id and status = 'draft'
  for update;

  if v_draft.id is null then
    raise exception 'Draft not found for page';
  end if;

  select coalesce(max(version_no), 0) + 1 into v_next_ver
  from public.site_page_versions
  where page_id = p_page_id;

  update public.site_page_versions
  set status = 'archived'
  where page_id = p_page_id and status = 'published';

  insert into public.site_page_versions (
    page_id, tenant_id, version_no, status, document, note, created_by
  )
  values (
    v_page.id,
    v_page.tenant_id,
    v_next_ver,
    'published',
    v_draft.document,
    p_note,
    auth.uid()
  )
  returning * into v_published;

  update public.site_pages
  set published_version_id = v_published.id,
      updated_at = now()
  where id = v_page.id;

  insert into public.system_events (tenant_id, actor_id, event_type, payload_json)
  values (
    v_page.tenant_id,
    auth.uid(),
    'site_page.published',
    jsonb_build_object(
      'page_id', v_page.id,
      'version_id', v_published.id,
      'version_no', v_published.version_no
    )
  );

  perform public.bump_tenant_snapshot_revision(v_page.tenant_id);
  return v_published;
end;
$$;

create or replace function public.admin_unpublish_site_page(p_page_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
begin
  select * into v_page from public.site_pages where id = p_page_id for update;
  if v_page.id is null then
    raise exception 'Page not found';
  end if;
  if not public.is_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  update public.site_page_versions
  set status = 'archived'
  where page_id = p_page_id and status = 'published';

  update public.site_pages
  set published_version_id = null, updated_at = now()
  where id = p_page_id;

  insert into public.system_events (tenant_id, actor_id, event_type, payload_json)
  values (
    v_page.tenant_id,
    auth.uid(),
    'site_page.unpublished',
    jsonb_build_object('page_id', v_page.id, 'slug', v_page.slug)
  );

  perform public.bump_tenant_snapshot_revision(v_page.tenant_id);
end;
$$;

create or replace function public.admin_restore_site_version(p_version_id uuid)
returns public.site_page_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target public.site_page_versions%rowtype;
  v_draft public.site_page_versions%rowtype;
begin
  select * into v_target from public.site_page_versions where id = p_version_id;
  if v_target.id is null then
    raise exception 'Version not found';
  end if;
  if not public.is_super_admin(v_target.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = v_target.page_id and status = 'draft'
  for update;

  if v_draft.id is not null then
    update public.site_page_versions
    set document = v_target.document, updated_at = now()
    where id = v_draft.id
    returning * into v_draft;
  else
    insert into public.site_page_versions (
      page_id, tenant_id, version_no, status, document, created_by
    )
    values (
      v_target.page_id, v_target.tenant_id, 0, 'draft', v_target.document, auth.uid()
    )
    returning * into v_draft;
  end if;

  return v_draft;
end;
$$;

create or replace function public.admin_delete_site_asset(p_asset_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset public.site_assets%rowtype;
  v_in_use boolean;
begin
  select * into v_asset from public.site_assets where id = p_asset_id;
  if v_asset.id is null then
    raise exception 'Asset not found';
  end if;
  if not public.is_super_admin(v_asset.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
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

  delete from public.site_assets where id = v_asset.id;

  begin
    delete from storage.objects
    where bucket_id = 'site-assets' and name = v_asset.storage_path;
  exception when others then
    null;
  end;
end;
$$;
