-- ============================================================================
-- 007_auth_and_judge_helpers.sql
-- Additive auth bootstrap, judge RLS read helpers, and token-gated judge RPCs
-- ============================================================================

-- 1. Check whether a tenant already has at least one admin profile
create or replace function public.has_tenant_admin(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where tenant_id = p_tenant_id
      and role_key in ('super_admin', 'festival_admin')
      and is_active = true
  );
$$;

grant execute on function public.has_tenant_admin(uuid) to anon, authenticated;

-- 2. Bootstrap a profile for the currently authenticated user
--    Assigns 'festival_admin' ONLY if p_claim_initial_admin is true AND the tenant
--    currently has zero admins; otherwise always assigns 'candidate'.
create or replace function public.bootstrap_user_profile(
  p_tenant_id uuid,
  p_full_name text,
  p_claim_initial_admin boolean default false
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.profiles%rowtype;
  v_email text;
  v_role text := 'candidate';
  v_created public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_existing from public.profiles where id = v_uid limit 1;
  if v_existing.id is not null then
    return v_existing;
  end if;

  select email into v_email from auth.users where id = v_uid limit 1;

  if p_claim_initial_admin and not public.has_tenant_admin(p_tenant_id) then
    v_role := 'festival_admin';
  end if;

  insert into public.profiles (id, tenant_id, role_key, email, full_name, is_active)
  values (
    v_uid,
    p_tenant_id,
    v_role,
    v_email,
    coalesce(nullif(trim(p_full_name), ''), split_part(coalesce(v_email, 'User'), '@', 1)),
    true
  )
  returning * into v_created;

  return v_created;
end;
$$;

grant execute on function public.bootstrap_user_profile(uuid, text, boolean) to authenticated;

-- 3. Allow authenticated users to update their own safe profile fields
create or replace function public.update_my_profile(
  p_full_name text,
  p_phone text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set
    full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
    phone = p_phone,
    updated_at = now()
  where id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.update_my_profile(text, text) to authenticated;

-- 4. Bump snapshot revision when results/schedules change
create or replace function public.bump_tenant_snapshot_revision(p_tenant_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev bigint;
begin
  if not public.is_tenant_stage_ops(p_tenant_id) then
    raise exception 'Forbidden';
  end if;

  update public.tenants
  set snapshot_revision = snapshot_revision + 1
  where id = p_tenant_id
  returning snapshot_revision into v_rev;

  return v_rev;
end;
$$;

grant execute on function public.bump_tenant_snapshot_revision(uuid) to authenticated;

-- 5. Additive RLS policies for authenticated judges & staff
do $$
begin
  begin
    create policy "tenant_staff_read_judges" on public.judges
      for select using (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "tenant_staff_read_schedule_judges" on public.schedule_judge_assignments
      for select using (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "judge_read_own_tenant_marks" on public.mark_entries
      for select using (public.current_user_tenant_id() = tenant_id and public.current_user_role() = 'judge');
  exception when duplicate_object then null;
  end;
end $$;

-- 6. Token-gated Judge Portal RPCs (allows approved tablet judges without email login)
create or replace function public.check_judge_token_status(p_token_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tok public.judge_tokens%rowtype;
  v_judge_name text;
begin
  select * into v_tok
  from public.judge_tokens
  where upper(token_code) = upper(trim(coalesce(p_token_code, '')))
  limit 1;

  if v_tok.id is null then
    return null;
  end if;

  if v_tok.expires_at <= now() and v_tok.approval_status in ('pending_approval', 'approved') then
    update public.judge_tokens
    set approval_status = 'expired'
    where id = v_tok.id
    returning * into v_tok;
  end if;

  select full_name into v_judge_name from public.judges where id = v_tok.judge_id;

  return jsonb_build_object(
    'id', v_tok.id,
    'tenant_id', v_tok.tenant_id,
    'festival_id', v_tok.festival_id,
    'judge_id', v_tok.judge_id,
    'judge_name', v_judge_name,
    'token_code', v_tok.token_code,
    'approval_status', v_tok.approval_status,
    'expires_at', v_tok.expires_at
  );
end;
$$;

grant execute on function public.check_judge_token_status(text) to anon, authenticated;

create or replace function public.get_judge_workspace_by_token(p_token_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tok public.judge_tokens%rowtype;
  v_judge public.judges%rowtype;
  v_assignments jsonb;
  v_criteria jsonb;
  v_entries jsonb;
  v_marks jsonb;
begin
  select * into v_tok
  from public.judge_tokens
  where upper(token_code) = upper(trim(coalesce(p_token_code, '')))
  limit 1;

  if v_tok.id is null or v_tok.approval_status <> 'approved' or v_tok.expires_at <= now() then
    raise exception 'Judge token is invalid, unapproved, or expired';
  end if;

  select * into v_judge from public.judges where id = v_tok.judge_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'assignment_id', sja.id,
    'schedule_id', s.id,
    'day_label', s.day_label,
    'start_time', s.start_time,
    'end_time', s.end_time,
    'status', s.status,
    'is_submitted', sja.is_submitted,
    'submitted_at', sja.submitted_at,
    'item_id', i.id,
    'item_name', i.name,
    'item_name_ml', i.name_ml,
    'item_code', i.code,
    'is_group', i.is_group,
    'category_name', c.name,
    'stage_name', st.name
  ) order by s.start_time asc), '[]'::jsonb)
  into v_assignments
  from public.schedule_judge_assignments sja
  join public.schedules s on s.id = sja.schedule_id
  join public.items i on i.id = s.item_id
  join public.categories c on c.id = i.category_id
  join public.stages st on st.id = s.stage_id
  where sja.judge_id = v_tok.judge_id;

  select coalesce(jsonb_agg(to_jsonb(sc.*) order by sc.sort_order asc), '[]'::jsonb)
  into v_criteria
  from public.scoring_criteria sc
  where sc.item_id in (
    select s.item_id
    from public.schedule_judge_assignments sja
    join public.schedules s on s.id = sja.schedule_id
    where sja.judge_id = v_tok.judge_id
  );

  -- Blind judging: returns entry ID & code_letter only (never candidate PII)
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'item_id', e.item_id,
    'entry_kind', e.entry_kind,
    'code_letter', e.code_letter,
    'checkin_status', e.checkin_status
  ) order by coalesce(e.code_letter, 'ZZZ') asc, e.created_at asc), '[]'::jsonb)
  into v_entries
  from public.entries e
  where e.festival_id = v_tok.festival_id
    and e.item_id in (
      select s.item_id
      from public.schedule_judge_assignments sja
      join public.schedules s on s.id = sja.schedule_id
      where sja.judge_id = v_tok.judge_id
    );

  select coalesce(jsonb_agg(to_jsonb(me.*)), '[]'::jsonb)
  into v_marks
  from public.mark_entries me
  where me.judge_id = v_tok.judge_id;

  return jsonb_build_object(
    'token', jsonb_build_object(
      'id', v_tok.id,
      'token_code', v_tok.token_code,
      'approval_status', v_tok.approval_status,
      'expires_at', v_tok.expires_at
    ),
    'judge', jsonb_build_object(
      'id', v_judge.id,
      'tenant_id', v_judge.tenant_id,
      'festival_id', v_judge.festival_id,
      'full_name', v_judge.full_name,
      'specialization', v_judge.specialization
    ),
    'assignments', v_assignments,
    'criteria', v_criteria,
    'entries', v_entries,
    'marks', v_marks
  );
end;
$$;

grant execute on function public.get_judge_workspace_by_token(text) to anon, authenticated;

create or replace function public.upsert_judge_mark_by_token(
  p_token_code text,
  p_schedule_id uuid,
  p_entry_id uuid,
  p_criteria_scores jsonb,
  p_total_marks numeric
)
returns public.mark_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tok public.judge_tokens%rowtype;
  v_assign public.schedule_judge_assignments%rowtype;
  v_row public.mark_entries%rowtype;
begin
  select * into v_tok
  from public.judge_tokens
  where upper(token_code) = upper(trim(coalesce(p_token_code, '')))
  limit 1;

  if v_tok.id is null or v_tok.approval_status <> 'approved' or v_tok.expires_at <= now() then
    raise exception 'Judge token is invalid, unapproved, or expired';
  end if;

  select * into v_assign
  from public.schedule_judge_assignments
  where schedule_id = p_schedule_id and judge_id = v_tok.judge_id
  limit 1;

  if v_assign.id is null then
    raise exception 'Judge is not assigned to this schedule';
  end if;

  if v_assign.is_submitted then
    raise exception 'Marks for this schedule have already been submitted and locked';
  end if;

  insert into public.mark_entries (
    tenant_id,
    schedule_id,
    judge_id,
    entry_id,
    criteria_scores_json,
    total_marks,
    is_locked
  ) values (
    v_tok.tenant_id,
    p_schedule_id,
    v_tok.judge_id,
    p_entry_id,
    coalesce(p_criteria_scores, '{}'::jsonb),
    p_total_marks,
    false
  )
  on conflict (schedule_id, judge_id, entry_id) do update
    set criteria_scores_json = excluded.criteria_scores_json,
        total_marks = excluded.total_marks,
        updated_at = now()
  where public.mark_entries.is_locked = false
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.upsert_judge_mark_by_token(text, uuid, uuid, jsonb, numeric) to anon, authenticated;

create or replace function public.submit_judge_schedule_by_token(
  p_token_code text,
  p_schedule_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tok public.judge_tokens%rowtype;
  v_assign public.schedule_judge_assignments%rowtype;
begin
  select * into v_tok
  from public.judge_tokens
  where upper(token_code) = upper(trim(coalesce(p_token_code, '')))
  limit 1;

  if v_tok.id is null or v_tok.approval_status <> 'approved' or v_tok.expires_at <= now() then
    raise exception 'Judge token is invalid, unapproved, or expired';
  end if;

  select * into v_assign
  from public.schedule_judge_assignments
  where schedule_id = p_schedule_id and judge_id = v_tok.judge_id
  limit 1;

  if v_assign.id is null then
    raise exception 'Judge is not assigned to this schedule';
  end if;

  update public.mark_entries
  set is_locked = true, updated_at = now()
  where schedule_id = p_schedule_id and judge_id = v_tok.judge_id;

  update public.schedule_judge_assignments
  set is_submitted = true, submitted_at = now()
  where id = v_assign.id;

  return true;
end;
$$;

grant execute on function public.submit_judge_schedule_by_token(text, uuid) to anon, authenticated;
