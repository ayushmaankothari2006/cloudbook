-- CloudBook Account Management: Unique Usernames, Profile Sync & Login Resolution
-- Applied to Supabase project: cloudbook (skngeodqgsiwykauvcsi)

alter table public.profiles
  add column if not exists username text;

alter table public.profiles
  drop constraint if exists profiles_username_format_check;

alter table public.profiles
  add constraint profiles_username_format_check
  check (username is null or username ~ '^[a-zA-Z0-9_.-]{3,32}$');

create unique index if not exists idx_profiles_username_lower
  on public.profiles (lower(username))
  where username is not null;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_raw_username text;
  v_username text := null;
begin
  v_raw_username := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if v_raw_username ~ '^[a-z0-9_.-]{3,32}$' then
    if not exists (
      select 1 from public.profiles
      where lower(username) = v_raw_username and id <> new.id
    ) then
      v_username := v_raw_username;
    end if;
  end if;

  insert into public.profiles (id, email, full_name, username, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    v_username,
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
        username = coalesce(excluded.username, public.profiles.username),
        avatar_url = case when excluded.avatar_url <> '' then excluded.avatar_url else public.profiles.avatar_url end,
        updated_at = now();
  return new;
end;
$$;

create or replace function private.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_raw_username text;
  v_username text := null;
begin
  v_raw_username := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if v_raw_username ~ '^[a-z0-9_.-]{3,32}$' then
    if not exists (
      select 1 from public.profiles
      where lower(username) = v_raw_username and id <> new.id
    ) then
      v_username := v_raw_username;
    end if;
  end if;

  update public.profiles
  set email = new.email,
      full_name = coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), full_name),
      username = coalesce(v_username, username),
      avatar_url = coalesce(nullif(new.raw_user_meta_data ->> 'avatar_url', ''), avatar_url),
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email, raw_user_meta_data on auth.users
  for each row execute function private.handle_user_updated();

create or replace function public.is_username_available(p_username text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean text := lower(trim(coalesce(p_username, '')));
begin
  if v_clean !~ '^[a-z0-9_.-]{3,32}$' then
    return false;
  end if;
  return not exists (
    select 1
    from public.profiles
    where lower(username) = v_clean
      and id is distinct from (select auth.uid())
  );
end;
$$;

create or replace function public.resolve_login_email(p_identifier text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean text := lower(trim(coalesce(p_identifier, '')));
  v_email text;
begin
  if v_clean = '' then
    return null;
  end if;
  if position('@' in v_clean) > 0 then
    return v_clean;
  end if;
  select p.email
    into v_email
  from public.profiles p
  where lower(p.username) = v_clean
  limit 1;
  return v_email;
end;
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
