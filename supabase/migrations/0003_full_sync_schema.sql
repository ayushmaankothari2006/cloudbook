-- CloudBook Full Frontend-Backend Sync Schema
-- Project: cloudbook (skngeodqgsiwykauvcsi)

-- 1. Workspaces / Notebooks table
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_key text not null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  color text not null default '#a855f7',
  plan text not null default 'Free Plan',
  is_shared boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_key)
);

create index if not exists idx_workspaces_user_sort on public.workspaces(user_id, sort_order);

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

alter table public.workspaces enable row level security;

drop policy if exists "Users can view their own workspaces" on public.workspaces;
create policy "Users can view their own workspaces"
  on public.workspaces for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own workspaces" on public.workspaces;
create policy "Users can create their own workspaces"
  on public.workspaces for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own workspaces" on public.workspaces;
create policy "Users can update their own workspaces"
  on public.workspaces for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own workspaces" on public.workspaces;
create policy "Users can delete their own workspaces"
  on public.workspaces for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Extend public.folders for multi-workspace & shared flags
alter table public.folders
  add column if not exists workspace_key text not null default 'ws-default',
  add column if not exists is_shared boolean not null default false;

create index if not exists idx_folders_user_ws on public.folders(user_id, workspace_key, sort_order);

-- 3. Extend public.notes for full canvas/ink/page setup/share/lock/soft-delete sync
alter table public.notes
  add column if not exists workspace_key text not null default 'ws-default',
  add column if not exists is_shared boolean not null default false,
  add column if not exists is_locked boolean not null default false,
  add column if not exists share_config jsonb not null default '{}'::jsonb,
  add column if not exists ink_strokes jsonb not null default '[]'::jsonb,
  add column if not exists page_color text not null default '',
  add column if not exists rule_style text not null default 'none',
  add column if not exists notify_mode text not null default 'Comments',
  add column if not exists deleted_at timestamptz null;

create index if not exists idx_notes_user_ws_active
  on public.notes(user_id, workspace_key)
  where deleted_at is null;

drop policy if exists "Public can view explicitly shared link notes" on public.notes;
create policy "Public can view explicitly shared link notes"
  on public.notes for select
  to anon, authenticated
  using (
    deleted_at is null
    and is_shared = true
    and coalesce(share_config ->> 'generalScope', 'anyone') = 'anyone'
  );

-- 4. Note Version History table
create table if not exists public.note_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  note_client_key text not null,
  version_client_key text not null,
  label text not null default 'Snapshot',
  title text not null default 'Untitled Note',
  content text not null default '',
  words integer not null default 0,
  author_name text not null default 'Author',
  created_at timestamptz not null default now(),
  unique (user_id, version_client_key)
);

create index if not exists idx_note_versions_lookup
  on public.note_versions(user_id, note_client_key, created_at desc);

alter table public.note_versions enable row level security;

drop policy if exists "Users can view their own note versions" on public.note_versions;
create policy "Users can view their own note versions"
  on public.note_versions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own note versions" on public.note_versions;
create policy "Users can create their own note versions"
  on public.note_versions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own note versions" on public.note_versions;
create policy "Users can delete their own note versions"
  on public.note_versions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. User Preferences (theme, ribbon, proofing, autocorrect, recent fonts, feed sticky notes, layout toggles)
create table if not exists public.user_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  theme text not null default 'dark',
  ribbon_layout text not null default 'simplified',
  ribbon_autohide boolean not null default false,
  proofing_lang text not null default 'en-US',
  autocorrect_enabled boolean not null default true,
  autocorrect_rules jsonb not null default '[]'::jsonb,
  recent_fonts jsonb not null default '["Segoe UI Emoji","Calibri","Calibri Light"]'::jsonb,
  recent_slash_ids jsonb not null default '["text","h1","todo","bullet","code","callout"]'::jsonb,
  feed_notes jsonb not null default '[]'::jsonb,
  active_workspace_key text not null default 'ws-default',
  active_note_key text not null default 'avl-trees',
  settings jsonb not null default '{"losslessMedia":true,"leftSidedCanvas":true,"notionHoverOutline":true}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "Users can view their own preferences" on public.user_preferences;
create policy "Users can view their own preferences"
  on public.user_preferences for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own preferences" on public.user_preferences;
create policy "Users can insert their own preferences"
  on public.user_preferences for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own preferences" on public.user_preferences;
create policy "Users can update their own preferences"
  on public.user_preferences for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own preferences" on public.user_preferences;
create policy "Users can delete their own preferences"
  on public.user_preferences for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 6. Real User Notifications table
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_key text not null,
  title text not null,
  body text not null default '',
  is_unread boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, client_key)
);

create index if not exists idx_notifications_user_created
  on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Users can view their own notifications" on public.notifications;
create policy "Users can view their own notifications"
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own notifications" on public.notifications;
create policy "Users can create their own notifications"
  on public.notifications for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own notifications" on public.notifications;
create policy "Users can update their own notifications"
  on public.notifications for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own notifications" on public.notifications;
create policy "Users can delete their own notifications"
  on public.notifications for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. Feedback Submissions table
create table if not exists public.feedback_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  kind text not null default 'like' check (kind in ('like', 'dislike', 'idea')),
  message text not null check (char_length(trim(message)) >= 1 and char_length(trim(message)) <= 4000),
  page_url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.feedback_submissions enable row level security;

drop policy if exists "Authenticated users can view their own feedback" on public.feedback_submissions;
create policy "Authenticated users can view their own feedback"
  on public.feedback_submissions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Authenticated users can submit feedback" on public.feedback_submissions;
create policy "Authenticated users can submit feedback"
  on public.feedback_submissions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Guests can submit anonymous feedback" on public.feedback_submissions;
create policy "Guests can submit anonymous feedback"
  on public.feedback_submissions for insert
  to anon
  with check (user_id is null);

-- 8. Expand Storage bucket for lossless images, audio recordings, PDFs & attachments
update storage.buckets
set allowed_mime_types = null,
    file_size_limit = 52428800,
    public = true
where id = 'cloudbook-assets';

drop policy if exists "Public can read shared cloudbook assets" on storage.objects;
create policy "Public can read shared cloudbook assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'cloudbook-assets');

-- 9. Explicit Data API grants
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.workspaces, public.folders, public.notes, public.note_versions, public.user_preferences, public.notifications, public.profiles to authenticated;
grant select, insert on public.feedback_submissions to authenticated;
grant select on public.notes to anon;
grant insert on public.feedback_submissions to anon;

-- 10. Enable Supabase Realtime replication for live multi-tab / multi-device sync
do $$
begin
  begin alter publication supabase_realtime add table public.workspaces; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.folders; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.notes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.note_versions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.user_preferences; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
end $$;
