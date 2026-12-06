-- ============================================================================
-- 005_rls_policies.sql
-- Multi-Tenant & Role-Based Row Level Security (RLS)
-- ============================================================================

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role_key from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.current_user_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'super_admin', false);
$$;

create or replace function public.is_tenant_admin(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin()
    or (public.current_user_tenant_id() = p_tenant_id and public.current_user_role() = 'festival_admin');
$$;

create or replace function public.is_tenant_stage_ops(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_tenant_admin(p_tenant_id)
    or (public.current_user_tenant_id() = p_tenant_id and public.current_user_role() in ('stage_manager', 'announcer'));
$$;

create or replace function public.current_team_leader_team_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select team_id from public.team_leader_assignments where profile_id = auth.uid() limit 1;
$$;

-- Enable RLS across every table
alter table public.tenants enable row level security;
alter table public.festivals enable row level security;
alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.system_api_keys enable row level security;
alter table public.system_events enable row level security;
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.teams enable row level security;
alter table public.team_leader_assignments enable row level security;
alter table public.scoring_rules enable row level security;
alter table public.scoring_criteria enable row level security;
alter table public.candidates enable row level security;
alter table public.entries enable row level security;
alter table public.stages enable row level security;
alter table public.schedules enable row level security;
alter table public.judges enable row level security;
alter table public.judge_tokens enable row level security;
alter table public.schedule_judge_assignments enable row level security;
alter table public.mark_entries enable row level security;
alter table public.results enable row level security;
alter table public.result_entries enable row level security;
alter table public.gallery enable row level security;
alter table public.generated_assets enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;

-- ----------------------------------------------------------------------------
-- Public / Anon Read Policies & Multi-Tenant Role Policies (Idempotent)
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    create policy "public_read_active_tenants" on public.tenants
      for select using (is_active = true or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_active_festivals" on public.festivals
      for select using (is_active = true or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_roles" on public.roles
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_categories" on public.categories
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_items" on public.items
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_teams" on public.teams
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_stages" on public.stages
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_schedules" on public.schedules
      for select using (true);
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_published_results" on public.results
      for select using (is_published = true or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_published_result_entries" on public.result_entries
      for select using (
        exists (
          select 1 from public.results r
          where r.id = result_entries.result_id
            and (r.is_published = true or public.is_tenant_admin(r.tenant_id))
        )
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_gallery" on public.gallery
      for select using (is_public = true or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_public_assets" on public.generated_assets
      for select using (is_public = true or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "public_read_notifications" on public.notifications
      for select using (target_role = 'all' or public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  -- --------------------------------------------------------------------------
  -- Super Admin & Festival Admin Write Policies
  -- --------------------------------------------------------------------------
  begin
    create policy "super_admin_manage_tenants" on public.tenants
      for all using (public.is_super_admin()) with check (public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_festivals" on public.festivals
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "self_or_admin_read_profiles" on public.profiles
      for select using (id = auth.uid() or public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_profiles" on public.profiles
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_api_keys" on public.system_api_keys
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_read_events" on public.system_events
      for select using (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_insert_events" on public.system_events
      for insert with check (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_categories" on public.categories
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_items" on public.items
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_teams" on public.teams
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_team_leaders" on public.team_leader_assignments
      for all using (public.is_tenant_admin(tenant_id) or profile_id = auth.uid())
      with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "tenant_staff_read_scoring_rules" on public.scoring_rules
      for select using (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_scoring_rules" on public.scoring_rules
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "tenant_staff_read_scoring_criteria" on public.scoring_criteria
      for select using (public.current_user_tenant_id() = tenant_id or public.is_super_admin());
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_scoring_criteria" on public.scoring_criteria
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_stages" on public.stages
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "ops_manage_schedules" on public.schedules
      for all using (public.is_tenant_stage_ops(tenant_id)) with check (public.is_tenant_stage_ops(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "staff_and_leaders_read_candidates" on public.candidates
      for select using (
        public.is_tenant_stage_ops(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and team_id = public.current_team_leader_team_id())
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_and_leaders_manage_candidates" on public.candidates
      for all using (
        public.is_tenant_admin(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and team_id = public.current_team_leader_team_id())
      )
      with check (
        public.is_tenant_admin(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and team_id = public.current_team_leader_team_id())
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "staff_and_leaders_read_entries" on public.entries
      for select using (
        public.is_tenant_stage_ops(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and (
          team_id = public.current_team_leader_team_id()
          or public.current_user_role() = 'judge'
        ))
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "staff_and_leaders_manage_entries" on public.entries
      for all using (
        public.is_tenant_stage_ops(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and team_id = public.current_team_leader_team_id())
      )
      with check (
        public.is_tenant_stage_ops(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and team_id = public.current_team_leader_team_id())
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_judges" on public.judges
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_judge_tokens" on public.judge_tokens
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_schedule_judges" on public.schedule_judge_assignments
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_and_judge_marks" on public.mark_entries
      for all using (
        public.is_tenant_admin(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and public.current_user_role() = 'judge' and is_locked = false)
      )
      with check (
        public.is_tenant_admin(tenant_id)
        or (public.current_user_tenant_id() = tenant_id and public.current_user_role() = 'judge' and is_locked = false)
      );
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_results" on public.results
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_result_entries" on public.result_entries
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_gallery" on public.gallery
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_generated_assets" on public.generated_assets
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_manage_notifications" on public.notifications
      for all using (public.is_tenant_admin(tenant_id)) with check (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;

  begin
    create policy "admin_read_push_subscriptions" on public.push_subscriptions
      for select using (public.is_tenant_admin(tenant_id));
  exception when duplicate_object then null;
  end;
end $$;
