-- What other members may see. Everything starts visible; members can switch each off in their account.
alter table public.profiles
  add column if not exists show_in_overview boolean not null default true,
  add column if not exists show_practices boolean not null default true,
  add column if not exists show_moon boolean not null default true;
