-- Life Hub — sfide con gli amici (v1.25). Eseguire una volta nel SQL Editor di Supabase.
-- Ognuno vede solo le sfide a cui partecipa; si entra con un codice di 6 lettere.
-- Nella sfida finiscono solo il nome, il colore e il totale (passi, allenamenti, giorni d'acqua o minuti di relax).

create table if not exists public.challenges (
  id         uuid primary key default gen_random_uuid(),
  code       text unique not null,
  title      text not null,
  metric     text not null check (metric in ('passi', 'allenamenti', 'acqua', 'relax')),
  start_date date not null,
  end_date   date not null,
  owner      uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_members (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  name         text not null,
  color        text,
  progress     numeric not null default 0,
  daily        jsonb not null default '{}',
  updated_at   timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;

-- membership check without recursive policies
create or replace function public.is_challenge_member(cid uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.challenge_members where challenge_id = cid and user_id = auth.uid())
$$;

drop policy if exists "see my challenges" on public.challenges;
drop policy if exists "create challenges" on public.challenges;
drop policy if exists "owner deletes" on public.challenges;
create policy "see my challenges" on public.challenges for select using (owner = auth.uid() or public.is_challenge_member(id));
create policy "create challenges" on public.challenges for insert with check (owner = auth.uid());
create policy "owner deletes" on public.challenges for delete using (owner = auth.uid());

drop policy if exists "see members" on public.challenge_members;
drop policy if exists "owner joins own" on public.challenge_members;
drop policy if exists "update own progress" on public.challenge_members;
drop policy if exists "leave" on public.challenge_members;
create policy "see members" on public.challenge_members for select using (public.is_challenge_member(challenge_id));
create policy "owner joins own" on public.challenge_members for insert
  with check (user_id = auth.uid() and exists (select 1 from public.challenges c where c.id = challenge_id and c.owner = auth.uid()));
create policy "update own progress" on public.challenge_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave" on public.challenge_members for delete using (user_id = auth.uid());

-- join with the code a friend sent
create or replace function public.join_challenge(p_code text, p_name text, p_color text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into cid from public.challenges where code = upper(trim(p_code));
  if cid is null then raise exception 'codice non valido'; end if;
  insert into public.challenge_members (challenge_id, user_id, name, color) values (cid, auth.uid(), p_name, p_color)
  on conflict (challenge_id, user_id) do update set name = excluded.name, color = excluded.color;
  return cid;
end $$;

grant execute on function public.join_challenge(text, text, text) to authenticated;
grant execute on function public.is_challenge_member(uuid) to authenticated;
grant select, insert, update, delete on table public.challenges, public.challenge_members to authenticated;
revoke all on table public.challenges, public.challenge_members from anon;
