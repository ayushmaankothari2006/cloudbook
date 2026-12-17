-- Security & Performance Hardening:
-- 1. Remove public SECURITY DEFINER auth-lookup RPCs (handled server-side in Edge Function `account-auth`)
-- 2. Add covering index for feedback_submissions.user_id FK
-- 3. Unify SELECT policies on public.notes into a single permissive policy

drop function if exists public.is_username_available(text);
drop function if exists public.resolve_login_email(text);

create index if not exists idx_feedback_submissions_user_id
  on public.feedback_submissions (user_id);

drop policy if exists "Users can view their own notes" on public.notes;
drop policy if exists "Public can view explicitly shared link notes" on public.notes;

create policy "Users can view own or public shared notes"
  on public.notes for select
  to anon, authenticated
  using (
    ((select auth.uid()) = user_id)
    or (
      deleted_at is null
      and is_shared = true
      and coalesce(share_config ->> 'generalScope', 'anyone') = 'anyone'
    )
  );
