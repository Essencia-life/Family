-- Member profile fields shown in the members overview. The photo lives in next_auth.users.image (a Vercel Blob URL).
create table if not exists public.profiles (
  user_id uuid primary key references next_auth.users (id) on delete cascade,
  country text,
  resident boolean not null default false,
  volunteered boolean not null default false,
  interests text[] not null default '{}'
);
alter table public.profiles enable row level security;
