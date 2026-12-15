-- The week is now calculated from published_on (ISO calendar week), so it is no longer stored.
drop index if exists public.practices_week_idx;
alter table public.practices drop column week;
create index on public.practices (published_on desc);
