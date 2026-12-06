-- Phase 14: Site Templates table for "Save page as template" & "My templates"
create table if not exists public.site_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  name text not null,
  document jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.site_templates enable row level security;

create policy "Tenant admins can manage site_templates"
  on public.site_templates
  for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.tenant_id = site_templates.tenant_id
        and p.role_key in ('super_admin', 'festival_admin')
    )
  );
