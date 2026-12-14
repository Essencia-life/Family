-- Member profiles: what is shown in the members overview, what other members may see, and the one-time welcome.
-- The photo is a file in the private `avatars` storage bucket; next_auth.users.image holds its key. Safe to run on a fresh database and on one that
-- already has an earlier version of this table.
create table if not exists public.profiles (
  user_id uuid primary key references next_auth.users (id) on delete cascade,
  country text,
  visited text check (visited in ('resident', 'volunteer', 'guest', 'participant')),
  interests text[] not null default '{}',
  -- Everything starts visible; members can switch each off in their account.
  show_in_overview boolean not null default true,
  show_practices boolean not null default true,
  show_moon boolean not null default true,
  onboarded_at timestamptz
);
alter table public.profiles enable row level security;

-- Upgrade an earlier version: add the new columns, turn the old checkboxes into "visited", then drop them.
alter table public.profiles
  add column if not exists visited text check (visited in ('resident', 'volunteer', 'guest', 'participant')),
  add column if not exists show_in_overview boolean not null default true,
  add column if not exists show_practices boolean not null default true,
  add column if not exists show_moon boolean not null default true,
  add column if not exists onboarded_at timestamptz;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'resident') then
    update public.profiles set visited = case when resident then 'resident' when volunteered then 'volunteer' end where visited is null;
  end if;
end $$;
alter table public.profiles drop column if exists resident, drop column if exists volunteered;

-- Everyone who exists when this runs has been here before; only accounts created later are sent to their profile once.
insert into public.profiles (user_id, onboarded_at)
select id, now() from next_auth.users
on conflict (user_id) do update set onboarded_at = coalesce(public.profiles.onboarded_at, now());

-- Private bucket for member photos. Only the server (service role) reads and writes it, via /avatar and /account/photo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 300000, array['image/webp', 'image/jpeg'])
on conflict (id) do update set allowed_mime_types = excluded.allowed_mime_types;
