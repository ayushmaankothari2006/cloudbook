# CloudBook Android App

Platform target for the upcoming **CloudBook Android** client inside the monorepo.

## Shared Dependencies
- `packages/shared`: Supabase URL/key config, storage quotas, OneNote font presets, and slash block metadata.
- `packages/supabase`: Supabase authentication and workspace/note persistence helpers.
- `supabase/migrations`: Shared Postgres schema, RLS policies, and lossless asset storage bucket (`cloudbook-assets`).
