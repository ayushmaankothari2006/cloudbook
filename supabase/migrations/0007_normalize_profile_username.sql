-- Ensure profile usernames are always normalized (trimmed & lowercased) on write
-- so exact .eq('username', ...) queries are case-insensitive and never hit LIKE wildcards.

create or replace function public.normalize_profile_username()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.username is not null then
    new.username := nullif(lower(trim(new.username)), '');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_normalize_username on public.profiles;
create trigger trg_profiles_normalize_username
  before insert or update of username on public.profiles
  for each row execute function public.normalize_profile_username();
