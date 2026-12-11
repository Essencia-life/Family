-- Members offer their own services (a session, a stay, a craft) to other members at a discount.
-- One offer per member for now (unique author_id); more offers could later come for an extra fee.
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null unique references next_auth.users (id) on delete cascade,
  author_name text not null, -- copied at write time: PostgREST cannot join across schemas
  title text not null,
  body text not null,
  discount text not null,
  contact text,
  updated_at timestamptz not null default now()
);

alter table public.offers enable row level security;
