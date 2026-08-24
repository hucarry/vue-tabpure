create table if not exists user_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table user_backups enable row level security;

drop policy if exists "users can read own backup" on user_backups;
create policy "users can read own backup"
on user_backups for select
using (auth.uid() = user_id);

drop policy if exists "users can insert own backup" on user_backups;
create policy "users can insert own backup"
on user_backups for insert
with check (auth.uid() = user_id);

drop policy if exists "users can update own backup" on user_backups;
create policy "users can update own backup"
on user_backups for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "users can delete own backup" on user_backups;
create policy "users can delete own backup"
on user_backups for delete
using (auth.uid() = user_id);
