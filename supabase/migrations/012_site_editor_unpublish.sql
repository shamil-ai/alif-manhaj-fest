-- ============================================================================
-- 012_site_editor_unpublish.sql
-- Adds admin_unpublish_site_page(p_page_id uuid) kill switch RPC
-- ============================================================================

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

  if not public.is_tenant_admin(v_page.tenant_id) then
    raise exception 'Forbidden';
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

revoke all on function public.admin_unpublish_site_page(uuid) from public;
grant execute on function public.admin_unpublish_site_page(uuid) to authenticated;
