-- ============================================================================
-- 011_site_editor_checks.sql
-- Manual SQL verification checks for 011_site_editor.sql
-- Run inside a transaction (BEGIN; ... ROLLBACK;) in Supabase SQL Editor.
-- ============================================================================

-- 1. Verify anon cannot select directly from site_pages, site_page_versions, site_assets
begin;
set local role anon;
-- Each of these three queries must return 0 rows or permission denied (RLS blocks anon):
select count(*) as anon_site_pages from public.site_pages;
select count(*) as anon_site_page_versions from public.site_page_versions;
select count(*) as anon_site_assets from public.site_assets;
rollback;

-- 2. Verify anon CAN call get_public_site_page (returns null when no version is published)
begin;
set local role anon;
select public.get_public_site_page(
  (select id from public.tenants limit 1),
  'home'
) as public_home_doc;
rollback;

-- 3. Verify non-admin (e.g., authenticated without admin profile or stage_manager) cannot call admin_* RPCs
begin;
set local role authenticated;
-- Simulate an unprivileged auth.uid() via request.jwt.claim.sub:
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000999', true);
-- Expected: ERROR: Forbidden
-- select * from public.admin_get_site_draft((select id from public.site_pages where slug = 'home' limit 1));
-- select * from public.admin_publish_site_draft((select id from public.site_pages where slug = 'home' limit 1), 'test');
rollback;

-- 4. Verify optimistic lock conflict detection, publish v1 -> v2, and restore
-- Replace <ADMIN_UUID> with an active festival_admin or super_admin user id from public.profiles:
/*
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '<ADMIN_UUID>', true);

do $$
declare
  v_page_id uuid;
  v_draft_1 public.site_page_versions;
  v_draft_2 public.site_page_versions;
  v_pub_1 public.site_page_versions;
  v_pub_2 public.site_page_versions;
  v_conflict_hit boolean := false;
begin
  select id into v_page_id from public.site_pages where slug = 'home' limit 1;

  -- Load initial draft
  v_draft_1 := public.admin_get_site_draft(v_page_id);

  -- Save draft cleanly (rotates draft id)
  v_draft_2 := public.admin_save_site_draft(
    v_page_id,
    '{"schema":1,"sections":[{"id":"hero","name":"Hero","visible":true,"kind":"builtin","builtinType":"hero"}]}'::jsonb,
    v_draft_1.id
  );

  -- Saving again with stale v_draft_1.id must raise DRAFT_CONFLICT
  begin
    perform public.admin_save_site_draft(
      v_page_id,
      '{"schema":1,"sections":[]}'::jsonb,
      v_draft_1.id
    );
  exception when others then
    if sqlerrm like '%DRAFT_CONFLICT%' then
      v_conflict_hit := true;
    end if;
  end;
  assert v_conflict_hit, 'Expected DRAFT_CONFLICT when saving with stale version id';

  -- Publish v1
  v_pub_1 := public.admin_publish_site_draft(v_page_id, 'First publish');
  assert v_pub_1.version_no = 1, 'Expected first published version_no = 1';

  -- Save updated draft and publish v2
  v_draft_2 := public.admin_save_site_draft(
    v_page_id,
    '{"schema":1,"sections":[]}'::jsonb,
    v_draft_2.id
  );
  v_pub_2 := public.admin_publish_site_draft(v_page_id, 'Second publish');
  assert v_pub_2.version_no = 2, 'Expected second published version_no = 2';

  -- Restore v1 back into draft
  v_draft_2 := public.admin_restore_site_version(v_pub_1.id);
  assert jsonb_array_length(v_draft_2.document->'sections') = 1, 'Expected restored draft to match v1 sections';
end $$;
rollback;
*/
