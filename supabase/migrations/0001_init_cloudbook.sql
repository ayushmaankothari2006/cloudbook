-- CloudBook Dedicated Supabase Schema
-- Run this in Supabase Dashboard -> SQL Editor for project: cloudbook (skngeodqgsiwykauvcsi)

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  client_key text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  parent_client_key text,
  title text not null check (char_length(trim(title)) >= 1 and char_length(trim(title)) <= 120),
  is_starred boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_key)
);

create index if not exists idx_folders_user_id on public.folders(user_id);

drop trigger if exists trg_folders_updated_at on public.folders;
create trigger trg_folders_updated_at
  before update on public.folders
  for each row execute function public.set_updated_at();

alter table public.folders enable row level security;

create policy "Users can view their own folders"
  on public.folders for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own folders"
  on public.folders for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own folders"
  on public.folders for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own folders"
  on public.folders for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  client_key text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  folder_client_key text not null default 'folder-cs204',
  folder_name text not null default 'CS 204: Algorithms',
  title text not null check (char_length(trim(title)) >= 1 and char_length(trim(title)) <= 200),
  content text not null default '',
  note_date text not null default '',
  note_time text not null default '',
  is_starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_key)
);

create index if not exists idx_notes_user_id on public.notes(user_id);
create index if not exists idx_notes_user_folder on public.notes(user_id, folder_client_key);

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

alter table public.notes enable row level security;

create policy "Users can view their own notes"
  on public.notes for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own notes"
  on public.notes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own notes"
  on public.notes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own notes"
  on public.notes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Storage bucket for CloudBook uploaded images/assets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cloudbook-assets',
  'cloudbook-assets',
  true,
  52428800,
  array['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

create policy "Users can view own cloudbook assets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cloudbook-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can upload own cloudbook assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cloudbook-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can update own cloudbook assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'cloudbook-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'cloudbook-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete own cloudbook assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cloudbook-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
