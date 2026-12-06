-- ============================================================================
-- 008_multi_admin_user_rpc.sql
-- Shared Multi-Admin RLS verification + admin_create_portal_user RPC
-- ============================================================================

alter table public.profiles
  add column if not exists team_id uuid references public.teams(id) on delete set null;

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
      and tenant_id = p_tenant_id
      and role_key in ('festival_admin', 'super_admin')
      and is_active = true
  ) then
    raise exception 'Unauthorized: active festival_admin required for tenant %', p_tenant_id;
  end if;

  if p_role_key not in ('festival_admin', 'team_leader', 'judge', 'candidate') then
    raise exception 'Invalid role_key: %. Must be festival_admin, team_leader, judge, or candidate', p_role_key;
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
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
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
    select 1
    from auth.identities
    where user_id = v_user_id
      and provider = 'email'
  ) then
    insert into auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      v_user_id::text,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', v_email,
        'email_verified', true,
        'phone_verified', false
      ),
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

grant execute on function public.admin_create_portal_user(uuid, text, text, text, text, uuid) to authenticated;
