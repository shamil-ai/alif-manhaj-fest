-- ============================================================================
-- 003_judging_results_media.sql
-- Judges, Tokens, Marks, Results, Gallery, Generated Assets, Notifications
-- ============================================================================

-- 17. Judges
create table if not exists public.judges (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  full_name text not null,
  phone text,
  specialization text,
  created_at timestamptz not null default now()
);

-- 18. Judge Access Tokens (Realtime approval workflow)
create table if not exists public.judge_tokens (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  judge_id uuid not null references public.judges(id) on delete cascade,
  token_code text not null unique,
  approval_status text not null default 'pending_approval'
    check (approval_status in ('pending_approval', 'approved', 'rejected', 'expired')),
  device_info text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_judge_tokens_updated_at') then
    create trigger trg_judge_tokens_updated_at
      before update on public.judge_tokens
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 19. Schedule <-> Judge Assignments
create table if not exists public.schedule_judge_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  schedule_id uuid not null references public.schedules(id) on delete cascade,
  judge_id uuid not null references public.judges(id) on delete cascade,
  is_submitted boolean not null default false,
  submitted_at timestamptz,
  unique (schedule_id, judge_id)
);

-- 20. Mark Entries (raw judge scores)
create table if not exists public.mark_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  schedule_id uuid not null references public.schedules(id) on delete cascade,
  judge_id uuid not null references public.judges(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  criteria_scores_json jsonb not null default '{}'::jsonb,
  total_marks numeric(6,2) not null default 0,
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (schedule_id, judge_id, entry_id)
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_mark_entries_updated_at') then
    create trigger trg_mark_entries_updated_at
      before update on public.mark_entries
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 21. Published / Draft Results Header per Item
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  schedule_id uuid references public.schedules(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  published_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (festival_id, item_id)
);

create index if not exists idx_results_published on public.results(tenant_id, festival_id, is_published);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_results_updated_at') then
    create trigger trg_results_updated_at
      before update on public.results
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 22. Result Entries (Positions, Grades & Auto-Computed Points)
create table if not exists public.result_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  result_id uuid not null references public.results(id) on delete cascade,
  entry_id uuid references public.entries(id) on delete set null,
  candidate_id uuid references public.candidates(id) on delete set null,
  team_id uuid not null references public.teams(id) on delete cascade,
  position int check (position in (1, 2, 3)),
  grade text check (grade in ('A', 'B', 'C', 'D')),
  total_marks numeric(6,2),
  points_awarded numeric(6,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_result_entries_team on public.result_entries(tenant_id, result_id, team_id);

-- 23. Gallery Media (Cloudflare R2 or Supabase Storage)
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  schedule_id uuid references public.schedules(id) on delete set null,
  day_label text,
  title text not null,
  title_ml text,
  object_key text not null,
  public_url text not null,
  thumbnail_url text,
  fingerprint_hash text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  unique (festival_id, fingerprint_hash)
);

create index if not exists idx_gallery_public on public.gallery(tenant_id, festival_id, is_public, created_at desc);

-- 24. Generated Assets (Konva Posters & Reports stored on R2)
create table if not exists public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  result_id uuid references public.results(id) on delete set null,
  asset_type text not null check (asset_type in ('poster', 'report', 'chest_card')),
  bucket_name text not null default 'fest-assets',
  object_key text not null,
  public_url text not null,
  metadata_json jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

-- 25. In-App Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  target_role text default 'all',
  candidate_slug text,
  title text not null,
  body text not null,
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  created_at timestamptz not null default now()
);

-- 26. Candidate Web Push Subscriptions (VAPID)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  candidate_slug text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Enable Realtime replication safely (idempotent)
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array[
    'judge_tokens',
    'mark_entries',
    'schedule_judge_assignments',
    'results',
    'result_entries',
    'schedules',
    'notifications'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', v_tbl);
    exception
      when duplicate_object then null;
    end;
  end loop;
end $$;
