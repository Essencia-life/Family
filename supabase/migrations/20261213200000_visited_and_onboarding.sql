-- One "visited Essência" answer replaces the resident and volunteered checkboxes.
alter table public.profiles
  add column if not exists visited text check (visited in ('resident', 'volunteer', 'guest', 'participant')),
  add column if not exists onboarded_at timestamptz;

update public.profiles set visited = case when resident then 'resident' when volunteered then 'volunteer' end where visited is null;
alter table public.profiles drop column if exists resident, drop column if exists volunteered;

-- Everyone who exists today has been here before; only new accounts are sent to their profile once.
insert into public.profiles (user_id, onboarded_at)
select id, now() from next_auth.users
on conflict (user_id) do update set onboarded_at = coalesce(public.profiles.onboarded_at, now());
