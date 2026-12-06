-- ============================================================================
-- 010_unified_consolium_admin.sql
-- Additive schema, views, and RPCs for Unified Consolium Admin ERP:
--   - Festivals: chest_numbers_locked flag
--   - Schedules: selected_topic, code_letters_locked flag
--   - Scoring rules: boost_item_ids, boost_multiplier, updated_at + revisions history
--   - Result entries: allow 'A+' grade alongside A/B/C/D
--   - Grace marks workspace (draft -> submitted) + leaderboard integration
--   - Candidate unit transfer logs with rollback support
--   - Judges: optional profile_id link + submit_auth_judge_schedule RPC
--   - Schedule conflict preview RPC (venue & candidate time clashes)
--   - Realtime publication for gallery and grace_marks
-- ============================================================================

-- 1. Festivals: Chest number lock flag
alter table public.festivals
  add column if not exists chest_numbers_locked boolean not null default false;

-- 2. Schedules: Stage topic draw & blind code letter lock
alter table public.schedules
  add column if not exists selected_topic text,
  add column if not exists code_letters_locked boolean not null default false;

-- 3. Scoring Rules: Boost items & updated_at + Revisions History
alter table public.scoring_rules
  add column if not exists boost_item_ids jsonb not null default '[]'::jsonb,
  add column if not exists boost_multiplier numeric(4,2) not null default 1.50,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_scoring_rules_updated_at') then
    create trigger trg_scoring_rules_updated_at
      before update on public.scoring_rules
      for each row execute function public.set_updated_at();
  end if;
end $$;

create table if not exists public.scoring_rule_revisions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  rule_id uuid references public.scoring_rules(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  reason text not null,
  snapshot_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_scoring_rule_revisions_tenant
  on public.scoring_rule_revisions(tenant_id, festival_id, created_at desc);

alter table public.scoring_rule_revisions enable row level security;

do $$
begin
  begin
    create policy "tenant_staff_read_scoring_rule_revisions" on public.scoring_rule_revisions
      for select using (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_scoring_rule_revisions" on public.scoring_rule_revisions
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;
end $$;

-- 4. Allow 'A+' grade in result_entries
do $$
declare
  v_conname text;
begin
  select conname into v_conname
  from pg_constraint
  where conrelid = 'public.result_entries'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%grade%'
  limit 1;

  if v_conname is not null then
    execute format('alter table public.result_entries drop constraint %I', v_conname);
  end if;

  alter table public.result_entries
    add constraint result_entries_grade_check
    check (grade is null or grade in ('A+', 'A', 'B', 'C', 'D'));
end $$;

-- 5. Grace Marks Workspace
create table if not exists public.grace_marks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  candidate_id uuid references public.candidates(id) on delete set null,
  reason text not null default '',
  points numeric(6,2) not null default 0,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  submitted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_grace_marks_tenant_status
  on public.grace_marks(tenant_id, festival_id, status);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_grace_marks_updated_at') then
    create trigger trg_grace_marks_updated_at
      before update on public.grace_marks
      for each row execute function public.set_updated_at();
  end if;
end $$;

alter table public.grace_marks enable row level security;

do $$
begin
  begin
    create policy "public_read_submitted_grace_marks" on public.grace_marks
      for select using (status = 'submitted' or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_grace_marks" on public.grace_marks
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;
end $$;

-- Update public leaderboard view to include submitted grace marks
create or replace view public.vw_public_leaderboard
with (security_invoker = true) as
with res_agg as (
  select
    re.team_id,
    coalesce(sum(case when r.is_published = true then re.points_awarded else 0 end), 0)::numeric(10,2) as result_points,
    count(case when r.is_published = true and re.position = 1 then 1 end)::int as first_count,
    count(case when r.is_published = true and re.position = 2 then 1 end)::int as second_count,
    count(case when r.is_published = true and re.position = 3 then 1 end)::int as third_count
  from public.result_entries re
  join public.results r on r.id = re.result_id
  group by re.team_id
),
grace_agg as (
  select
    gm.team_id,
    coalesce(sum(case when gm.status = 'submitted' then gm.points else 0 end), 0)::numeric(10,2) as grace_points
  from public.grace_marks gm
  group by gm.team_id
)
select
  t.tenant_id,
  t.festival_id,
  t.id as team_id,
  t.name as team_name,
  t.name_ml as team_name_ml,
  t.code as team_code,
  t.color_hex,
  (coalesce(ra.result_points, 0) + coalesce(ga.grace_points, 0))::numeric(10,2) as total_points,
  coalesce(ra.first_count, 0)::int as first_count,
  coalesce(ra.second_count, 0)::int as second_count,
  coalesce(ra.third_count, 0)::int as third_count
from public.teams t
left join res_agg ra on ra.team_id = t.id
left join grace_agg ga on ga.team_id = t.id;

-- Submit all draft grace marks for a festival
create or replace function public.submit_all_grace_marks(
  p_tenant_id uuid,
  p_festival_id uuid
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
begin
  if not public.is_tenant_admin(p_tenant_id) then
    raise exception 'Forbidden: admin access required';
  end if;

  update public.grace_marks
  set status = 'submitted',
      submitted_at = now(),
      updated_at = now()
  where tenant_id = p_tenant_id
    and festival_id = p_festival_id
    and status = 'draft';

  get diagnostics v_count = row_count;

  update public.tenants
  set snapshot_revision = snapshot_revision + 1
  where id = p_tenant_id;

  return v_count;
end;
$$;

grant execute on function public.submit_all_grace_marks(uuid, uuid) to authenticated;

-- 6. Candidate Unit Transfer Logs & Rollback
create table if not exists public.candidate_transfer_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  festival_id uuid not null references public.festivals(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  from_team_id uuid references public.teams(id) on delete set null,
  to_team_id uuid not null references public.teams(id) on delete cascade,
  candidate_snapshots jsonb not null default '[]'::jsonb,
  reason text not null default '',
  rolled_back boolean not null default false,
  rolled_back_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_candidate_transfer_logs_tenant
  on public.candidate_transfer_logs(tenant_id, festival_id, created_at desc);

alter table public.candidate_transfer_logs enable row level security;

do $$
begin
  begin
    create policy "admin_manage_transfer_logs" on public.candidate_transfer_logs
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;
end $$;

-- 7. Judges profile link + Authenticated Judge Final Submit RPC
alter table public.judges
  add column if not exists profile_id uuid references public.profiles(id) on delete set null;

create or replace function public.submit_auth_judge_schedule(
  p_schedule_id uuid,
  p_judge_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assign public.schedule_judge_assignments%rowtype;
  v_role text;
  v_tenant uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_assign
  from public.schedule_judge_assignments
  where schedule_id = p_schedule_id
    and judge_id = p_judge_id
  limit 1;

  if v_assign.id is null then
    raise exception 'Judge is not assigned to this schedule';
  end if;

  v_role := public.current_user_role();
  v_tenant := public.current_user_tenant_id();

  if not (
    public.is_super_admin()
    or (v_tenant = v_assign.tenant_id and v_role in ('festival_admin', 'judge'))
  ) then
    raise exception 'Forbidden: active judge or admin access required';
  end if;

  update public.mark_entries
  set is_locked = true,
      updated_at = now()
  where schedule_id = p_schedule_id
    and judge_id = p_judge_id;

  update public.schedule_judge_assignments
  set is_submitted = true,
      submitted_at = now()
  where id = v_assign.id;

  return true;
end;
$$;

grant execute on function public.submit_auth_judge_schedule(uuid, uuid) to authenticated;

-- 8. Schedule Conflict Preview RPC (Venue & Candidate time clashes)
create or replace function public.preview_schedule_conflicts(
  p_tenant_id uuid,
  p_festival_id uuid,
  p_schedule_id uuid default null,
  p_stage_id uuid default null,
  p_item_id uuid default null,
  p_start_time timestamptz default null,
  p_end_time timestamptz default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_venue_conflicts jsonb;
  v_candidate_conflicts jsonb;
begin
  if not public.is_tenant_stage_ops(p_tenant_id) then
    raise exception 'Forbidden';
  end if;

  if p_start_time is null or p_end_time is null then
    return jsonb_build_object('venue_conflicts', '[]'::jsonb, 'candidate_conflicts', '[]'::jsonb);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'schedule_id', s.id,
    'item_name', i.name,
    'stage_name', st.name,
    'start_time', s.start_time,
    'end_time', s.end_time
  )), '[]'::jsonb)
  into v_venue_conflicts
  from public.schedules s
  join public.items i on i.id = s.item_id
  join public.stages st on st.id = s.stage_id
  where s.tenant_id = p_tenant_id
    and s.festival_id = p_festival_id
    and (p_schedule_id is null or s.id <> p_schedule_id)
    and s.stage_id = p_stage_id
    and s.status <> 'postponed'
    and s.start_time < p_end_time
    and s.end_time > p_start_time;

  if p_item_id is null then
    v_candidate_conflicts := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(distinct jsonb_build_object(
      'candidate_id', c.id,
      'chest_number', c.chest_number,
      'full_name', c.full_name,
      'conflicting_item', i2.name,
      'conflicting_stage', st2.name,
      'start_time', s2.start_time,
      'end_time', s2.end_time
    )), '[]'::jsonb)
    into v_candidate_conflicts
    from public.entries e1
    join public.candidates c on c.id = e1.candidate_id
    join public.entries e2 on e2.candidate_id = e1.candidate_id and e2.item_id <> e1.item_id
    join public.schedules s2 on s2.item_id = e2.item_id and s2.festival_id = e2.festival_id
    join public.items i2 on i2.id = s2.item_id
    join public.stages st2 on st2.id = s2.stage_id
    where e1.tenant_id = p_tenant_id
      and e1.festival_id = p_festival_id
      and e1.item_id = p_item_id
      and e1.candidate_id is not null
      and (p_schedule_id is null or s2.id <> p_schedule_id)
      and s2.status <> 'postponed'
      and s2.start_time < p_end_time
      and s2.end_time > p_start_time;
  end if;

  return jsonb_build_object(
    'venue_conflicts', v_venue_conflicts,
    'candidate_conflicts', v_candidate_conflicts
  );
end;
$$;

grant execute on function public.preview_schedule_conflicts(uuid, uuid, uuid, uuid, uuid, timestamptz, timestamptz) to authenticated;

-- 9. Enable Realtime on gallery & grace_marks
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['gallery', 'grace_marks'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', v_tbl);
    exception
      when duplicate_object then null;
    end;
  end loop;
end $$;
