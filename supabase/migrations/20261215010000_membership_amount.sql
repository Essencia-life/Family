-- What the member actually pays per period (after discounts), in cents; null until the first sync.
alter table public.memberships add column if not exists amount_cents int;
