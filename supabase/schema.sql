-- Life Hub: sync store. Run once in the Supabase SQL editor (project in an EU region).
-- One generic table: every local record is stored as jsonb. Row Level Security limits
-- each user to their own rows.

create table if not exists public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  tbl        text        not null,
  id         text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  primary key (user_id, tbl, id)
);

create index if not exists records_user_updated on public.records (user_id, updated_at);

alter table public.records enable row level security;

-- Supabase projects created from 2026 no longer give the app's roles access to new tables:
-- without this grant the app gets "permission denied for table records". Only signed-in users
-- (authenticated), and the rules below still limit each one to their own rows.
grant select, insert, update, delete on table public.records to authenticated;
revoke all on table public.records from anon;

drop policy if exists "own rows select" on public.records;
drop policy if exists "own rows insert" on public.records;
drop policy if exists "own rows update" on public.records;
drop policy if exists "own rows delete" on public.records;

create policy "own rows select" on public.records for select using (auth.uid() = user_id);
create policy "own rows insert" on public.records for insert with check (auth.uid() = user_id);
create policy "own rows update" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows delete" on public.records for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Phase 4: bank connection (Enable Banking). Only the Edge Function (service role)
-- touches these tables: RLS on, no policies = no access from the app.

create table if not exists public.bank_auth (
  state      text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  bank_name  text,
  created_at timestamptz not null default now()
);

create table if not exists public.bank_sessions (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  session_id  text not null,
  valid_until timestamptz,
  accounts    jsonb not null default '[]',
  bank_name   text,
  last_sync   timestamptz
);

alter table public.bank_auth enable row level security;
alter table public.bank_sessions enable row level security;

-- The Edge Function works as service_role: projects created from 2026 need these grants too.
grant select, insert, update, delete on table public.records, public.bank_auth, public.bank_sessions to service_role;
revoke all on table public.bank_auth, public.bank_sessions from anon, authenticated;

-- Optional: daily bank sync at 06:30 UTC (needs the pg_cron and pg_net extensions enabled).
-- Replace <PROJECT_REF> and <SERVICE_ROLE_KEY>.
-- select cron.schedule('lifehub-bank-sync', '30 6 * * *', $$
--   select net.http_post(
--     url := 'https://<PROJECT_REF>.supabase.co/functions/v1/bank/sync',
--     headers := '{"Authorization": "Bearer <SERVICE_ROLE_KEY>", "Content-Type": "application/json"}'::jsonb,
--     body := '{"all": true}'::jsonb
--   );
-- $$);

-- ---------------------------------------------------------------------------
-- v1.25: sfide con gli amici -> vedi supabase/challenges.sql (eseguilo anche lui una volta).
