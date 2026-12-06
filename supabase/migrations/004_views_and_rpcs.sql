-- ============================================================================
-- 004_views_and_rpcs.sql
-- Public Read Views (vw_public_*) + Public/Operational RPC Functions
-- ============================================================================

-- 1. Public Leaderboard View (strictly aggregates published results only)
create or replace view public.vw_public_leaderboard
with (security_invoker = true) as
select
  t.tenant_id,
  t.festival_id,
  t.id as team_id,
  t.name as team_name,
  t.name_ml as team_name_ml,
  t.code as team_code,
  t.color_hex,
  coalesce(sum(case when r.is_published = true then re.points_awarded else 0 end), 0)::numeric(10,2) as total_points,
  count(case when r.is_published = true and re.position = 1 then 1 end)::int as first_count,
  count(case when r.is_published = true and re.position = 2 then 1 end)::int as second_count,
  count(case when r.is_published = true and re.position = 3 then 1 end)::int as third_count
from public.teams t
left join public.result_entries re on re.team_id = t.id
left join public.results r on r.id = re.result_id
group by t.tenant_id, t.festival_id, t.id, t.name, t.name_ml, t.code, t.color_hex;

-- 2. Public Published Results View (projects public-safe columns only; omits candidate phone/PII)
create or replace view public.vw_public_results as
select
  r.tenant_id,
  r.festival_id,
  r.id as result_id,
  r.item_id,
  i.name as item_name,
  i.name_ml as item_name_ml,
  i.item_type,
  i.category_id,
  c.name as category_name,
  c.name_ml as category_name_ml,
  r.published_at,
  re.candidate_id,
  coalesce(cand.full_name, e.group_name, 'Team Entry') as candidate_name,
  cand.full_name_ml as candidate_name_ml,
  cand.chest_number,
  re.team_id,
  t.name as team_name,
  t.code as team_code,
  t.color_hex as team_color,
  re.position,
  re.grade,
  re.total_marks,
  re.points_awarded
from public.results r
join public.result_entries re on re.result_id = r.id
join public.items i on i.id = r.item_id
join public.categories c on c.id = i.category_id
join public.teams t on t.id = re.team_id
left join public.candidates cand on cand.id = re.candidate_id
left join public.entries e on e.id = re.entry_id
where r.is_published = true;

-- 3. Public Schedule View
create or replace view public.vw_public_schedule
with (security_invoker = true) as
select
  s.id as schedule_id,
  s.tenant_id,
  s.festival_id,
  s.day_label,
  s.start_time,
  s.end_time,
  s.status,
  s.item_id,
  i.name as item_name,
  i.name_ml as item_name_ml,
  i.item_type,
  i.category_id,
  c.name as category_name,
  c.name_ml as category_name_ml,
  s.stage_id,
  st.name as stage_name,
  st.name_ml as stage_name_ml,
  st.location as stage_location
from public.schedules s
join public.items i on i.id = s.item_id
join public.categories c on c.id = i.category_id
join public.stages st on st.id = s.stage_id;

-- 4. Public Participants View (excludes phone / private attributes)
create or replace view public.vw_public_participants as
select
  cand.id,
  cand.tenant_id,
  cand.festival_id,
  cand.team_id,
  t.name as team_name,
  t.code as team_code,
  t.color_hex as team_color,
  cand.category_id,
  c.name as category_name,
  c.name_ml as category_name_ml,
  cand.chest_number,
  cand.slug,
  cand.full_name,
  cand.full_name_ml,
  cand.full_name_ar
from public.candidates cand
join public.teams t on t.id = cand.team_id
join public.categories c on c.id = cand.category_id
where cand.is_terminated = false;

-- 5. Public Live Status View (active stages & latest published announcements)
create or replace view public.vw_public_live_status
with (security_invoker = true) as
select
  s.tenant_id,
  s.festival_id,
  s.id as schedule_id,
  st.name as stage_name,
  i.name as item_name,
  i.name_ml as item_name_ml,
  c.name as category_name,
  s.status,
  s.start_time,
  s.end_time
from public.schedules s
join public.stages st on st.id = s.stage_id
join public.items i on i.id = s.item_id
join public.categories c on c.id = i.category_id
where s.status in ('live', 'scheduled');

-- ============================================================================
-- Public & Operational RPC Functions
-- ============================================================================

create or replace function public.get_public_leaderboard(
  p_tenant_id uuid,
  p_festival_id uuid default null
)
returns table (
  team_id uuid,
  team_name text,
  team_name_ml text,
  team_code text,
  color_hex text,
  total_points numeric,
  first_count int,
  second_count int,
  third_count int
)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.team_id,
    v.team_name,
    v.team_name_ml,
    v.team_code,
    v.color_hex,
    v.total_points,
    v.first_count,
    v.second_count,
    v.third_count
  from public.vw_public_leaderboard v
  where v.tenant_id = p_tenant_id
    and (p_festival_id is null or v.festival_id = p_festival_id)
  order by v.total_points desc, v.first_count desc, v.second_count desc, v.team_name asc;
$$;

create or replace function public.get_public_published_results(
  p_tenant_id uuid,
  p_festival_id uuid default null,
  p_category_id uuid default null,
  p_item_id uuid default null
)
returns setof public.vw_public_results
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.vw_public_results v
  where v.tenant_id = p_tenant_id
    and (p_festival_id is null or v.festival_id = p_festival_id)
    and (p_category_id is null or v.category_id = p_category_id)
    and (p_item_id is null or v.item_id = p_item_id)
  order by v.published_at desc nulls last, v.position asc nulls last;
$$;

create or replace function public.get_public_schedules_scoped(
  p_tenant_id uuid,
  p_festival_id uuid default null,
  p_day_label text default null,
  p_stage_id uuid default null
)
returns setof public.vw_public_schedule
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.vw_public_schedule v
  where v.tenant_id = p_tenant_id
    and (p_festival_id is null or v.festival_id = p_festival_id)
    and (p_day_label is null or v.day_label = p_day_label)
    and (p_stage_id is null or v.stage_id = p_stage_id)
  order by v.start_time asc;
$$;

create or replace function public.search_public_candidate_profiles(
  p_tenant_id uuid,
  p_query text
)
returns table (
  id uuid,
  chest_number text,
  slug text,
  full_name text,
  full_name_ml text,
  full_name_ar text,
  team_name text,
  team_code text,
  team_color text,
  category_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cand.id,
    cand.chest_number,
    cand.slug,
    cand.full_name,
    cand.full_name_ml,
    cand.full_name_ar,
    t.name as team_name,
    t.code as team_code,
    t.color_hex as team_color,
    c.name as category_name
  from public.candidates cand
  join public.teams t on t.id = cand.team_id
  join public.categories c on c.id = cand.category_id
  where cand.tenant_id = p_tenant_id
    and cand.is_terminated = false
    and (
      cand.full_name ilike '%' || coalesce(p_query, '') || '%'
      or coalesce(cand.full_name_ml, '') ilike '%' || coalesce(p_query, '') || '%'
      or cand.chest_number ilike '%' || coalesce(p_query, '') || '%'
    )
  order by cand.chest_number asc
  limit 40;
$$;

create or replace function public.get_public_candidate_profile(
  p_tenant_id uuid,
  p_slug text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_candidate jsonb;
  v_entries jsonb;
  v_results jsonb;
begin
  select to_jsonb(p.*) into v_candidate
  from public.vw_public_participants p
  where p.tenant_id = p_tenant_id and p.slug = p_slug
  limit 1;

  if v_candidate is null then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'entry_id', e.id,
    'item_id', i.id,
    'item_name', i.name,
    'item_name_ml', i.name_ml,
    'item_type', i.item_type,
    'checkin_status', e.checkin_status,
    'stage_name', st.name,
    'start_time', s.start_time,
    'schedule_status', s.status
  ) order by s.start_time asc nulls last), '[]'::jsonb)
  into v_entries
  from public.entries e
  join public.items i on i.id = e.item_id
  left join public.schedules s on s.item_id = i.id and s.festival_id = e.festival_id
  left join public.stages st on st.id = s.stage_id
  where e.candidate_id = (v_candidate->>'id')::uuid;

  select coalesce(jsonb_agg(to_jsonb(r.*) order by r.published_at desc), '[]'::jsonb)
  into v_results
  from public.vw_public_results r
  where r.candidate_id = (v_candidate->>'id')::uuid;

  return jsonb_build_object(
    'candidate', v_candidate,
    'entries', v_entries,
    'results', v_results
  );
end;
$$;

create or replace function public.get_public_snapshot(p_tenant_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tenant public.tenants%rowtype;
  v_festival public.festivals%rowtype;
begin
  select * into v_tenant from public.tenants where id = p_tenant_id and is_active = true limit 1;
  if v_tenant.id is null then
    return null;
  end if;

  select * into v_festival from public.festivals where tenant_id = p_tenant_id and is_active = true order by start_at desc limit 1;
  if v_festival.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'tenant_id', v_tenant.id,
    'revision', v_tenant.snapshot_revision::text,
    'features', v_tenant.modules_json,
    'branding', v_tenant.branding_json,
    'festival', to_jsonb(v_festival),
    'leaderboard', coalesce((select jsonb_agg(l) from public.get_public_leaderboard(p_tenant_id, v_festival.id) l), '[]'::jsonb),
    'results', coalesce((select jsonb_agg(r) from public.get_public_published_results(p_tenant_id, v_festival.id, null, null) r), '[]'::jsonb),
    'schedules', coalesce((select jsonb_agg(s) from public.get_public_schedules_scoped(p_tenant_id, v_festival.id, null, null) s), '[]'::jsonb)
  );
end;
$$;

create or replace function public.get_my_login_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profiles where id = auth.uid() limit 1;
$$;

-- Explicit grants for public views & RPCs
grant select on
  public.vw_public_leaderboard,
  public.vw_public_results,
  public.vw_public_schedule,
  public.vw_public_participants,
  public.vw_public_live_status
to anon, authenticated;

grant execute on function
  public.get_public_leaderboard(uuid, uuid),
  public.get_public_published_results(uuid, uuid, uuid, uuid),
  public.get_public_schedules_scoped(uuid, uuid, text, uuid),
  public.search_public_candidate_profiles(uuid, text),
  public.get_public_candidate_profile(uuid, text),
  public.get_public_snapshot(uuid)
to anon, authenticated;

grant execute on function public.get_my_login_profile() to authenticated;
