-- A practice can be done again and again: one row per member, practice and day (Lisbon time).
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'practised' and column_name = 'day') then
    alter table public.practised add column day date;
    update public.practised set day = (practised_at at time zone 'Europe/Lisbon')::date;
    alter table public.practised alter column day set not null;
  end if;
end $$;

alter table public.practised drop constraint if exists practised_pkey;
create unique index if not exists practised_user_practice_day on public.practised (user_id, practice_id, day);
