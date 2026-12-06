-- ============================================================================
-- 002_festival_entities.sql
-- Categories, Items, Teams, Scoring Rules, Candidates, Entries, Stages, Schedules
-- ============================================================================

-- 7. Categories (e.g., Junior, Senior, General, Sub-Junior)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  name text not null,
  name_ml text,
  name_ar text,
  code text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (festival_id, code)
);

create index if not exists idx_categories_festival on public.categories(tenant_id, festival_id, sort_order);

-- 8. Competition Items (Stage Events & Creative Arts / Off-Stage)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  name_ml text,
  name_ar text,
  item_type text not null check (item_type in ('stage', 'off_stage')),
  is_group boolean not null default false,
  max_participants int not null default 1,
  code text not null,
  created_at timestamptz not null default now(),
  unique (festival_id, code)
);

create index if not exists idx_items_festival_cat on public.items(tenant_id, festival_id, category_id, item_type);

-- 9. Competing Teams / Houses / Units
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  name text not null,
  name_ml text,
  code text not null,
  color_hex text not null default '#0B5D43',
  logo_url text,
  created_at timestamptz not null default now(),
  unique (festival_id, code)
);

create index if not exists idx_teams_festival on public.teams(tenant_id, festival_id);

-- 10. Team Leader Assignments (links profile -> team)
create table if not exists public.team_leader_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (festival_id, profile_id)
);

-- 11. Scoring Rules (position points + grade thresholds)
create table if not exists public.scoring_rules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  name text not null,
  is_group_rule boolean not null default false,
  position_points_json jsonb not null default '{"1": 5, "2": 3, "3": 1}'::jsonb,
  grade_thresholds_json jsonb not null default '[{"grade": "A", "min_percent": 70, "points": 5}, {"grade": "B", "min_percent": 60, "points": 3}, {"grade": "C", "min_percent": 50, "points": 1}]'::jsonb,
  created_at timestamptz not null default now()
);

-- 12. Scoring Criteria per Item
create table if not exists public.scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  label text not null,
  max_marks numeric(6,2) not null default 100,
  sort_order int not null default 0
);

-- 13. Candidates / Participants
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  chest_number text not null,
  slug text not null,
  full_name text not null,
  full_name_ml text,
  full_name_ar text,
  phone text,
  is_terminated boolean not null default false,
  created_at timestamptz not null default now(),
  unique (festival_id, chest_number),
  unique (festival_id, slug)
);

create index if not exists idx_candidates_lookup on public.candidates(tenant_id, festival_id, team_id, category_id);

-- 14. Entries / Registrations
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  candidate_id uuid references public.candidates(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  entry_kind text not null default 'individual' check (entry_kind in ('individual', 'group')),
  group_name text,
  code_letter text,
  checkin_status text not null default 'registered' check (checkin_status in ('registered', 'checked_in', 'performed', 'absent')),
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_entries_item on public.entries(tenant_id, festival_id, item_id, team_id);

-- 15. Stages / Venues
create table if not exists public.stages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  name text not null,
  name_ml text,
  location text,
  capacity int
);

-- 16. Schedules / Timetable
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  stage_id uuid not null references public.stages(id) on delete cascade,
  day_label text not null default 'Day 1',
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'postponed')),
  is_locked boolean not null default false,
  topics_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_schedules_festival_time on public.schedules(tenant_id, festival_id, start_time);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_schedules_updated_at') then
    create trigger trg_schedules_updated_at
      before update on public.schedules
      for each row execute function public.set_updated_at();
  end if;
end $$;
