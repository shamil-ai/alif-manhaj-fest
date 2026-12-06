-- Phase 18: Custom Font Upload table
create table if not exists public.site_fonts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  name text not null,
  storage_path text not null,
  mime text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.site_fonts enable row level security;

create policy "Tenant admins can manage site_fonts"
  on public.site_fonts
  for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.tenant_id = site_fonts.tenant_id
        and p.role_key in ('super_admin', 'festival_admin')
    )
  );
