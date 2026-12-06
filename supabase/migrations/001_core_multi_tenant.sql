-- ============================================================================
-- 001_core_multi_tenant.sql
-- Multi-tenant core tables: tenants, festivals, roles, profiles, API keys, events
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Tenants (each institution / festival deployment)
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  domain text,
  modules_json jsonb not null default '{"public_page": true, "leaderboard": true, "schedule": true, "gallery": true, "candidate_portal": true, "team_portal": true, "ai_assistant": false}'::jsonb,
  branding_json jsonb not null default '{"primary": "#0B5D43", "secondary": "#C59B27", "accent": "#0F766E"}'::jsonb,
  snapshot_revision bigint not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_tenants_updated_at') then
    create trigger trg_tenants_updated_at
      before update on public.tenants
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 2. Festivals (a tenant can host multiple annual editions, e.g. 2k26)
create table if not exists public.festivals (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  name_ml text,
  year text not null default '2k26',
  tagline text,
  tagline_ml text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  venue_address text,
  contact_json jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_festivals_tenant on public.festivals(tenant_id, is_active);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_festivals_updated_at') then
    create trigger trg_festivals_updated_at
      before update on public.festivals
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 3. Roles lookup
create table if not exists public.roles (
  key text primary key,
  label text not null,
  description text
);

insert into public.roles (key, label, description) values
  ('super_admin', 'Super Admin', 'Full multi-tenant control across all festivals'),
  ('festival_admin', 'Festival Admin', 'Full management within assigned tenant'),
  ('stage_manager', 'Stage Manager', 'Check-in, code letters, and stage queue control'),
  ('announcer', 'Announcer', 'Live stage callouts and announcements'),
  ('team_leader', 'Team Leader', 'Unit roster, program registration, and substitutions'),
  ('judge', 'Judge', 'Token/approval-gated competition scoring'),
  ('candidate', 'Candidate', 'Participant portal & schedule notifications')
on conflict (key) do nothing;

-- 4. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  role_key text not null references public.roles(key),
  username text,
  phone text,
  email text,
  full_name text not null,
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, username)
);

create index if not exists idx_profiles_tenant_role on public.profiles(tenant_id, role_key);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_profiles_updated_at') then
    create trigger trg_profiles_updated_at
      before update on public.profiles
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 5. System API Keys (Gemini / external keys; NEVER exposed to public/anon)
create table if not exists public.system_api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  provider text not null check (provider in ('gemini', 'vapid')),
  api_key_encrypted text not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, provider)
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_system_api_keys_updated_at') then
    create trigger trg_system_api_keys_updated_at
      before update on public.system_api_keys
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 6. Audit / System Events
create table if not exists public.system_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_system_events_tenant_created on public.system_events(tenant_id, created_at desc);
