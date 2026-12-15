-- Set when a member asks to delete their account. Logging in again clears it; a daily job deletes accounts after the grace period (src/lib/server/deletion.ts).
alter table public.profiles add column if not exists deletion_requested_at timestamptz;
