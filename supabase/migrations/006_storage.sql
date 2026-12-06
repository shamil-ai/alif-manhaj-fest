-- ============================================================================
-- 006_storage.sql
-- Supabase Storage buckets and access policies (Gallery + Generated Assets)
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('gallery', 'gallery', true),
  ('generated-assets', 'generated-assets', false)
on conflict (id) do nothing;

do $$
begin
  begin
    create policy "public_read_gallery_objects"
    on storage.objects for select
    using (bucket_id = 'gallery');
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_write_gallery_objects"
    on storage.objects for insert
    to authenticated
    with check (
      bucket_id = 'gallery'
      and public.current_user_role() in ('super_admin', 'festival_admin')
    );
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_update_gallery_objects"
    on storage.objects for update
    to authenticated
    using (
      bucket_id = 'gallery'
      and public.current_user_role() in ('super_admin', 'festival_admin')
    );
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_delete_gallery_objects"
    on storage.objects for delete
    to authenticated
    using (
      bucket_id = 'gallery'
      and public.current_user_role() in ('super_admin', 'festival_admin')
    );
  exception when duplicate_object then null;
  end;
end $$;
