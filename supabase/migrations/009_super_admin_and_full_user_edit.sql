-- ============================================================================
-- 009_super_admin_and_full_user_edit.sql
-- Super Admin + Festival Admin shared full edit permissions & user update RPC
-- ============================================================================

create or replace function public.is_tenant_admin(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin()
    or (
      public.current_user_tenant_id() = p_tenant_id
      and public.current_user_role() in ('super_admin', 'festival_admin')
    );
$$;

create or replace function public.admin_create_portal_user(
  p_tenant_id uuid,
  p_email text,
  p_password text,
  p_full_name text,
  p_role_key text,
  p_team_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_full_name text := trim(coalesce(p_full_name, ''));
  v_hash text;
  v_user_id uuid;
  v_festival_id uuid;
  v_profile public.profiles;
begin
  if not exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and (
        (tenant_id = p_tenant_id and role_key in ('super_admin', 'festival_admin'))
        or role_key = 'super_admin'
      )
      and is_active = true
  ) then
    raise exception 'Unauthorized: active super_admin or festival_admin required';
  end if;

  if p_role_key not in ('super_admin', 'festival_admin', 'team_leader', 'judge', 'candidate', 'stage_manager', 'announcer') then
    raise exception 'Invalid role_key: %', p_role_key;
  end if;

  if length(coalesce(p_password, '')) < 6 then
    raise exception 'Password must be at least 6 characters';
  end if;

  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Valid email address is required';
  end if;

  if v_full_name = '' then
    raise exception 'Full name is required';
  end if;

  v_hash := extensions.crypt(p_password, extensions.gen_salt('bf'));

  select id into v_user_id
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_user_id is not null then
    update auth.users
    set encrypted_password = v_hash,
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', v_full_name),
        updated_at = now()
    where id = v_user_id;
  else
    v_user_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      v_hash,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_full_name),
      now(),
      now()
    );
  end if;

  if not exists (
    select 1 from auth.identities where user_id = v_user_id and provider = 'email'
  ) then
    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      v_user_id::text,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
      'email',
      now(),
      now(),
      now()
    );
  end if;

  insert into public.profiles (id, tenant_id, role_key, email, full_name, team_id, is_active)
  values (v_user_id, p_tenant_id, p_role_key, v_email, v_full_name, p_team_id, true)
  on conflict (id) do update set
    tenant_id = excluded.tenant_id,
    role_key = excluded.role_key,
    email = excluded.email,
    full_name = excluded.full_name,
    team_id = coalesce(excluded.team_id, public.profiles.team_id),
    is_active = true,
    updated_at = now()
  returning * into v_profile;

  if p_role_key = 'team_leader' and p_team_id is not null then
    select id into v_festival_id
    from public.festivals
    where tenant_id = p_tenant_id and is_active = true
    order by start_at desc
    limit 1;

    if v_festival_id is not null then
      insert into public.team_leader_assignments (tenant_id, festival_id, team_id, profile_id)
      values (p_tenant_id, v_festival_id, p_team_id, v_user_id)
      on conflict (festival_id, profile_id) do update set
        team_id = excluded.team_id;
    end if;
  end if;

  return to_jsonb(v_profile);
end;
$$;

create or replace function public.admin_update_portal_user(
  p_tenant_id uuid,
  p_user_id uuid,
  p_full_name text,
  p_email text default null,
  p_role_key text default null,
  p_team_id uuid default null,
  p_is_active boolean default true,
  p_new_password text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_full_name text := trim(coalesce(p_full_name, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_hash text;
  v_festival_id uuid;
  v_profile public.profiles;
begin
  if not exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and (
        (tenant_id = p_tenant_id and role_key in ('super_admin', 'festival_admin'))
        or role_key = 'super_admin'
      )
      and is_active = true
  ) then
    raise exception 'Unauthorized: active super_admin or festival_admin required';
  end if;

  if v_full_name = '' then
    raise exception 'Full name is required';
  end if;

  if p_role_key is not null and p_role_key not in ('super_admin', 'festival_admin', 'team_leader', 'judge', 'candidate', 'stage_manager', 'announcer') then
    raise exception 'Invalid role_key: %', p_role_key;
  end if;

  if p_new_password is not null and trim(p_new_password) <> '' and length(p_new_password) < 6 then
    raise exception 'New password must be at least 6 characters';
  end if;

  update public.profiles
  set full_name = v_full_name,
      email = case when v_email <> '' then v_email else email end,
      role_key = coalesce(p_role_key, role_key),
      team_id = p_team_id,
      is_active = coalesce(p_is_active, is_active),
      updated_at = now()
  where id = p_user_id
    and tenant_id = p_tenant_id
  returning * into v_profile;

  if v_profile.id is null then
    raise exception 'Profile not found for user % in tenant %', p_user_id, p_tenant_id;
  end if;

  if p_new_password is not null and trim(p_new_password) <> '' then
    v_hash := extensions.crypt(p_new_password, extensions.gen_salt('bf'));
  end if;

  update auth.users
  set email = case when v_email <> '' then v_email else email end,
      encrypted_password = coalesce(v_hash, encrypted_password),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', v_full_name),
      updated_at = now()
  where id = p_user_id;

  if v_email <> '' then
    update auth.identities
    set identity_data = coalesce(identity_data, '{}'::jsonb) || jsonb_build_object('email', v_email, 'email_verified', true),
        updated_at = now()
    where user_id = p_user_id and provider = 'email';
  end if;

  if v_profile.role_key = 'team_leader' and p_team_id is not null then
    select id into v_festival_id
    from public.festivals
    where tenant_id = p_tenant_id and is_active = true
    order by start_at desc
    limit 1;

    if v_festival_id is not null then
      insert into public.team_leader_assignments (tenant_id, festival_id, team_id, profile_id)
      values (p_tenant_id, v_festival_id, p_team_id, p_user_id)
      on conflict (festival_id, profile_id) do update set
        team_id = excluded.team_id;
    end if;
  elsif v_profile.role_key <> 'team_leader' or p_team_id is null then
    delete from public.team_leader_assignments
    where tenant_id = p_tenant_id and profile_id = p_user_id;
  end if;

  return to_jsonb(v_profile);
end;
$$;

grant execute on function public.admin_create_portal_user(uuid, text, text, text, text, uuid) to authenticated;
grant execute on function public.admin_update_portal_user(uuid, uuid, text, text, text, uuid, boolean, text) to authenticated;
