-- ============================================================================
-- 012_site_editor_unpublish_checks.sql
-- Manual SQL verification checks for admin_unpublish_site_page
-- ============================================================================

-- 1. Non-admin cannot call admin_unpublish_site_page
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000999', true);
-- Expected: ERROR: Forbidden
-- select public.admin_unpublish_site_page((select id from public.site_pages where slug = 'home' limit 1));
rollback;

-- 2. Admin unpublishes and get_public_site_page returns null afterwards
/*
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '<ADMIN_UUID>', true);

do $$
declare
  v_page_id uuid;
  v_tenant_id uuid;
  v_doc jsonb;
begin
  select id, tenant_id into v_page_id, v_tenant_id
  from public.site_pages
  where slug = 'home'
  limit 1;

  perform public.admin_unpublish_site_page(v_page_id);
  v_doc := public.get_public_site_page(v_tenant_id, 'home');
  assert v_doc is null, 'Expected get_public_site_page to return null after unpublish';
end $$;
rollback;
*/
