-- True once the member cancelled: access runs until renews_on, then ends.
alter table public.memberships add column if not exists cancel_at_period_end boolean not null default false;
