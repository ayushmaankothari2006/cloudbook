-- Security Hardening Migration for CloudBook
-- Drops the permissive anonymous/authenticated bucket listing policy on storage.objects.
-- Because `cloudbook-assets` is a public bucket, direct object asset URLs under
-- `/storage/v1/object/public/cloudbook-assets/...` continue to resolve without
-- exposing bucket-wide file enumeration via Storage `.list()` APIs.

drop policy if exists "Public can read shared cloudbook assets" on storage.objects;
