# CloudBook Windows App

Platform target for the upcoming **CloudBook Windows** desktop client inside the monorepo.

## Shared Dependencies
- `apps/web`: Core workspace UI and editor modules.
- `packages/shared`: Supabase URL/key config, storage quotas, OneNote font presets, and slash block metadata.
- `packages/supabase`: Supabase authentication and cloud sync client.
- `supabase/migrations`: Shared Postgres schema, RLS policies, and storage bucket (`cloudbook-assets`).
