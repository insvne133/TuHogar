-- TuHogar: case condivise fra telefoni. Tutto con prefisso tuhogar_ per restare separato dal resto del progetto.
-- Applicata al progetto Supabase il 2026-11-30. Richiede «Allow anonymous sign-ins» attivo.

create table public.tuhogar_households (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.tuhogar_members (
  household_id uuid not null references public.tuhogar_households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index tuhogar_members_user_idx on public.tuhogar_members (user_id);

create table public.tuhogar_items (
  household_id uuid not null references public.tuhogar_households (id) on delete cascade,
  kind text not null check (kind in ('members','tasks','shopping','pantry','recipes','plan','transactions','recurring','notes','messages','meta')),
  id text not null check (char_length(id) between 1 and 100),
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (household_id, kind, id),
  constraint tuhogar_items_size check (data is null or octet_length(data::text) <= 100000)
);
create index tuhogar_items_sync_idx on public.tuhogar_items (household_id, updated_at);

-- L'ora dell'ultima modifica la decide il server, non il telefono.
create function public.tuhogar_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger tuhogar_items_touch before insert or update on public.tuhogar_items
  for each row execute function public.tuhogar_touch();

create function public.tuhogar_is_member(h uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tuhogar_members m where m.household_id = h and m.user_id = auth.uid());
$$;

alter table public.tuhogar_households enable row level security;
alter table public.tuhogar_members enable row level security;
alter table public.tuhogar_items enable row level security;

create policy "tuhogar: vedo le mie case" on public.tuhogar_households
  for select to authenticated using (public.tuhogar_is_member(id));
create policy "tuhogar: vedo le mie iscrizioni" on public.tuhogar_members
  for select to authenticated using (user_id = (select auth.uid()));
create policy "tuhogar: leggo i dati della mia casa" on public.tuhogar_items
  for select to authenticated using (public.tuhogar_is_member(household_id));
create policy "tuhogar: aggiungo dati alla mia casa" on public.tuhogar_items
  for insert to authenticated with check (public.tuhogar_is_member(household_id));
create policy "tuhogar: modifico i dati della mia casa" on public.tuhogar_items
  for update to authenticated using (public.tuhogar_is_member(household_id)) with check (public.tuhogar_is_member(household_id));

-- Crea una casa con un codice invito (8 caratteri, senza lettere ambigue) e iscrive chi la crea.
create function public.tuhogar_create_household() returns table (household_id uuid, invite_code text)
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  loop
    code := '';
    for i in 1..8 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into public.tuhogar_households (invite_code) values (code) returning id into hid;
      exit;
    exception when unique_violation then
      -- codice già usato: ne genero un altro
    end;
  end loop;
  insert into public.tuhogar_members (household_id, user_id) values (hid, auth.uid());
  return query select hid, code;
end $$;

-- Entra in una casa con il codice invito. Restituisce null se il codice non esiste.
create function public.tuhogar_join_household(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select h.id into hid from public.tuhogar_households h
    where h.invite_code = upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'));
  if hid is null then return null; end if;
  insert into public.tuhogar_members (household_id, user_id) values (hid, auth.uid())
    on conflict do nothing;
  return hid;
end $$;

revoke all on function public.tuhogar_create_household() from public, anon;
revoke all on function public.tuhogar_join_household(text) from public, anon;
revoke all on function public.tuhogar_is_member(uuid) from public, anon;
grant execute on function public.tuhogar_create_household() to authenticated;
grant execute on function public.tuhogar_join_household(text) to authenticated;
grant execute on function public.tuhogar_is_member(uuid) to authenticated;
revoke all on function public.tuhogar_touch() from public, anon, authenticated;

revoke all on public.tuhogar_households, public.tuhogar_members, public.tuhogar_items from anon;

-- Aggiornamenti in tempo reale per i dati della casa.
alter publication supabase_realtime add table public.tuhogar_items;
