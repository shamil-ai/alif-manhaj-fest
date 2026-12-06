-- ============================================================================
-- 014_site_editor_super_admin.sql
-- Enforces strict super_admin-only write/publish access to /editor tables,
-- storage objects (`site-assets`), and site editor RPCs.
-- ============================================================================

create or replace function public.is_tenant_super_admin(p_tenant_id uuid)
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
      and p.is_active = true
      and p.role_key = 'super_admin'
      and (p.tenant_id = p_tenant_id or p.role_key = 'super_admin')
  );
$$;

revoke all on function public.is_tenant_super_admin(uuid) from public;
grant execute on function public.is_tenant_super_admin(uuid) to authenticated;

-- Tighten RLS policies on site editor tables
drop policy if exists "admin_all_site_pages" on public.site_pages;
create policy "super_admin_all_site_pages"
  on public.site_pages
  for all
  to authenticated
  using (public.is_tenant_super_admin(tenant_id))
  with check (public.is_tenant_super_admin(tenant_id));

drop policy if exists "admin_all_site_page_versions" on public.site_page_versions;
create policy "super_admin_all_site_page_versions"
  on public.site_page_versions
  for all
  to authenticated
  using (public.is_tenant_super_admin(tenant_id))
  with check (public.is_tenant_super_admin(tenant_id));

drop policy if exists "admin_all_site_assets" on public.site_assets;
create policy "super_admin_all_site_assets"
  on public.site_assets
  for all
  to authenticated
  using (public.is_tenant_super_admin(tenant_id))
  with check (public.is_tenant_super_admin(tenant_id));

drop policy if exists "Tenant admins can manage site_templates" on public.site_templates;
create policy "super_admin_manage_site_templates"
  on public.site_templates
  for all
  to authenticated
  using (public.is_tenant_super_admin(tenant_id))
  with check (public.is_tenant_super_admin(tenant_id));

drop policy if exists "Tenant admins can manage site_fonts" on public.site_fonts;
create policy "super_admin_manage_site_fonts"
  on public.site_fonts
  for all
  to authenticated
  using (public.is_tenant_super_admin(tenant_id))
  with check (public.is_tenant_super_admin(tenant_id));

-- Storage write/delete policies for site-assets (keep public_read_site_assets_objects)
drop policy if exists "admin_insert_site_assets_objects" on storage.objects;
create policy "super_admin_insert_site_assets_objects"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_super_admin(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "admin_update_site_assets_objects" on storage.objects;
create policy "super_admin_update_site_assets_objects"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_super_admin(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_super_admin(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "admin_delete_site_assets_objects" on storage.objects;
create policy "super_admin_delete_site_assets_objects"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_tenant_super_admin(((storage.foldername(name))[1])::uuid)
  );

-- Update SECURITY DEFINER RPCs to require super_admin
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

  if not public.is_tenant_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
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
    page_id, tenant_id, version_no, status, document, created_by
  )
  values (
    v_page.id, v_page.tenant_id, 0, 'draft', v_seed_doc, auth.uid()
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

  if not public.is_tenant_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  select * into v_draft
  from public.site_page_versions
  where page_id = p_page_id
    and status = 'draft'
  for update;

  if v_draft.id is null or p_expected_version_id is null or v_draft.id <> p_expected_version_id then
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

  if not public.is_tenant_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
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
    page_id, tenant_id, version_no, status, document, note, created_by
  )
  values (
    v_page.id, v_page.tenant_id, v_next_no, 'published', v_draft.document, v_clean_note, auth.uid()
  )
  returning * into v_published;

  update public.site_pages
  set published_version_id = v_published.id,
      updated_at = now()
  where id = v_page.id;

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

  if not public.is_tenant_super_admin(v_target.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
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
      page_id, tenant_id, version_no, status, document, created_by
    )
    values (
      v_target.page_id, v_target.tenant_id, 0, 'draft', v_target.document, auth.uid()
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

  if not public.is_tenant_super_admin(v_asset.tenant_id) then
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

  delete from public.site_assets
  where id = v_asset.id;

  begin
    delete from storage.objects
    where bucket_id = 'site-assets'
      and name = v_asset.storage_path;
  exception when others then
    null;
  end;
end;
$$;

create or replace function public.admin_unpublish_site_page(
  p_page_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page public.site_pages%rowtype;
begin
  select * into v_page
  from public.site_pages
  where id = p_page_id
  for update;

  if v_page.id is null then
    raise exception 'Page not found';
  end if;

  if not public.is_tenant_super_admin(v_page.tenant_id) then
    raise exception 'Forbidden: Super Admin access required';
  end if;

  update public.site_page_versions
  set status = 'archived'
  where page_id = p_page_id
    and status = 'published';

  update public.site_pages
  set published_version_id = null,
      updated_at = now()
  where id = p_page_id;

  insert into public.system_events (tenant_id, actor_id, event_type, payload_json)
  values (
    v_page.tenant_id,
    auth.uid(),
    'site_page.unpublished',
    jsonb_build_object(
      'page_id', v_page.id,
      'slug', v_page.slug
    )
  );

  perform public.bump_tenant_snapshot_revision(v_page.tenant_id);
end;
$$;
