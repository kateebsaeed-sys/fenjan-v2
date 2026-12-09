-- Fenjan V2 paywall: tables and server functions (5 Dec 2026).
-- Run once in Supabase > SQL Editor. Safe to run again: it only creates what is missing and replaces the functions.
--
-- Nobody reads or writes these tables directly from the website: RLS is on with no policies and no grants.
-- The website only calls the fj_* functions below, which check who is calling.
-- Owner (admin) = the Google account fenjan.om@gmail.com.

create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
create table if not exists public.fj_players (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  credits     int  not null default 0 check (credits >= 0),
  free_used   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.fj_devices (
  device_id   text primary key,
  user_id     uuid references auth.users(id) on delete set null,
  free_at     timestamptz not null default now()
);

-- letters (9 Dec 2026): the first letters game of an account is free, once per account and per device
alter table public.fj_players add column if not exists lfree_used boolean not null default false;
create table if not exists public.fj_ldevices (
  device_id   text primary key,
  user_id     uuid references auth.users(id) on delete set null,
  at          timestamptz not null default now()
);

create table if not exists public.fj_codes (
  code        text primary key,
  games       int  not null check (games > 0),
  note        text,
  created_at  timestamptz not null default now(),
  used_by     uuid references auth.users(id) on delete set null,
  used_at     timestamptz
);

create table if not exists public.fj_questions (
  id    text primary key,          -- "cat-i", same id as in the page
  cat   text not null,
  pack  int  not null,             -- 0 = free pack (also in the page), -1 = not in any pack
  slot  int  not null,
  lv    int  not null,
  d     jsonb not null             -- the question array exactly as in BUILTIN
);
create index if not exists fj_questions_cat_pack on public.fj_questions(cat, pack);

create table if not exists public.fj_plays (
  user_id  uuid not null references auth.users(id) on delete cascade,
  cat      text not null,
  pack     int  not null,
  at       timestamptz not null default now(),
  primary key (user_id, cat, pack)
);

create table if not exists public.fj_tours (
  user_id  uuid not null references auth.users(id) on delete cascade,
  tour_key text not null,
  matches  int  not null default 0,
  at       timestamptz not null default now(),
  primary key (user_id, tour_key)
);

create table if not exists public.fj_games (
  id       bigint generated always as identity primary key,
  user_id  uuid references auth.users(id) on delete set null,
  kind     text not null,           -- game | tour
  mode     text not null,           -- free | paid | tour-match
  cost     int  not null,
  cats     text[] not null,
  at       timestamptz not null default now()
);

create table if not exists public.fj_redeem_fails (
  user_id  uuid not null,
  at       timestamptz not null default now()
);

alter table public.fj_players      enable row level security;
alter table public.fj_devices      enable row level security;
alter table public.fj_codes        enable row level security;
alter table public.fj_questions    enable row level security;
alter table public.fj_plays        enable row level security;
alter table public.fj_tours        enable row level security;
alter table public.fj_games        enable row level security;
alter table public.fj_redeem_fails enable row level security;
alter table public.fj_ldevices     enable row level security;
revoke all on public.fj_ldevices from anon, authenticated;
revoke all on public.fj_players, public.fj_devices, public.fj_codes, public.fj_questions,
  public.fj_plays, public.fj_tours, public.fj_games, public.fj_redeem_fails from anon, authenticated;

-- ---------- helpers ----------
create or replace function public.fj_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'fenjan.om@gmail.com'
$$;

create or replace function public.fj_player() returns public.fj_players
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.fj_players;
begin
  if uid is null then raise exception 'login' using errcode = 'P0001'; end if;
  insert into fj_players(id, email) values (uid, auth.jwt() ->> 'email') on conflict (id) do nothing;
  select * into p from fj_players where id = uid;
  return p;
end $$;

create or replace function public.fj_plays_of(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(cat, packs), '{}'::jsonb)
  from (select cat, jsonb_agg(pack order by pack) packs from fj_plays where user_id = uid group by cat) t
$$;

-- ---------- player functions ----------
-- who am I: credits, is the free game still available on this account and this device, packs already played
create or replace function public.fj_me(p_device text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players;
begin
  p := fj_player();
  return jsonb_build_object(
    'email', p.email, 'credits', p.credits,
    'free', (not p.free_used) and not exists (select 1 from fj_devices where device_id = p_device),
    'lfree', (not p.lfree_used) and not exists (select 1 from fj_ldevices where device_id = p_device),
    'plays', fj_plays_of(p.id), 'admin', fj_is_admin());
end $$;

-- start a game: uses the free game, or 1 credit, or 2 credits for a whole tournament (first match only).
-- p_kind 'letters': a letters game (its questions are in the page): free once, then 1 credit; p_cats is empty.
-- p_packs: {"cat": pack number or null for "next unplayed pack"}. Returns the questions of the chosen packs.
create or replace function public.fj_start(p_device text, p_kind text, p_cats text[], p_packs jsonb, p_tour text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p public.fj_players; uid uuid; v_mode text; v_cost int := 0; c text; k int; n int; want jsonb;
  chosen jsonb := '{}'::jsonb; t public.fj_tours;
begin
  p := fj_player(); uid := p.id;
  select * into p from fj_players where id = uid for update;
  if p_kind not in ('game', 'tour', 'letters') then raise exception 'kind'; end if;
  if p_device is null or length(p_device) < 8 or length(p_device) > 80 then raise exception 'device'; end if;

  if p_kind = 'letters' then
    if not p.lfree_used and not exists (select 1 from fj_ldevices where device_id = p_device) then
      update fj_players set lfree_used = true where id = uid;
      insert into fj_ldevices(device_id, user_id) values (p_device, uid) on conflict (device_id) do nothing;
      insert into fj_games(user_id, kind, mode, cost, cats) values (uid, 'letters', 'free', 0, '{}');
      return jsonb_build_object('ok', true, 'mode', 'free', 'cost', 0, 'credits', p.credits, 'qs', '[]'::jsonb);
    end if;
    if p.credits < 1 then
      return jsonb_build_object('ok', false, 'reason', 'credits', 'credits', p.credits, 'need', 1);
    end if;
    update fj_players set credits = credits - 1 where id = uid;
    insert into fj_games(user_id, kind, mode, cost, cats) values (uid, 'letters', 'paid', 1, '{}');
    return jsonb_build_object('ok', true, 'mode', 'paid', 'cost', 1, 'credits', p.credits - 1, 'qs', '[]'::jsonb);
  end if;

  if coalesce(array_length(p_cats, 1), 0) not between 1 and 6 then raise exception 'cats'; end if;

  if p_kind = 'game' and not p.free_used and not exists (select 1 from fj_devices where device_id = p_device) then
    v_mode := 'free';
  elsif p_kind = 'tour' then
    if p_tour is null or length(p_tour) > 80 then raise exception 'tour'; end if;
    select * into t from fj_tours where user_id = uid and tour_key = p_tour for update;
    if found then
      if t.matches >= 12 then return jsonb_build_object('ok', false, 'reason', 'tour_full', 'credits', p.credits); end if;
      v_mode := 'tour-match';
    else
      v_mode := 'paid'; v_cost := 2;
    end if;
  else
    v_mode := 'paid'; v_cost := 1;
  end if;

  if p.credits < v_cost then
    return jsonb_build_object('ok', false, 'reason', 'credits', 'credits', p.credits, 'need', v_cost);
  end if;

  -- choose a pack for every category
  foreach c in array p_cats loop
    select count(distinct pack) into n from fj_questions where cat = c and pack >= 0;
    if n = 0 then continue; end if;                       -- not a built-in category: the page plays it as before
    if v_mode = 'free' then
      k := 0;
    else
      want := p_packs -> c;
      if want is not null and jsonb_typeof(want) = 'number' and (want::text)::int between 0 and n - 1 then
        k := (want::text)::int;
      else
        select min(g) into k from generate_series(0, n - 1) g
          where not exists (select 1 from fj_plays where user_id = uid and cat = c and pack = g);
        if k is null then delete from fj_plays where user_id = uid and cat = c; k := 0; end if;
      end if;
    end if;
    insert into fj_plays(user_id, cat, pack) values (uid, c, k) on conflict do nothing;
    chosen := chosen || jsonb_build_object(c, k);
  end loop;

  -- charge
  if v_mode = 'free' then
    update fj_players set free_used = true where id = uid;
    insert into fj_devices(device_id, user_id) values (p_device, uid) on conflict (device_id) do nothing;
  else
    update fj_players set credits = credits - v_cost where id = uid;
  end if;
  if p_kind = 'tour' then
    insert into fj_tours(user_id, tour_key, matches) values (uid, p_tour, 1)
      on conflict (user_id, tour_key) do update set matches = fj_tours.matches + 1;
  end if;
  insert into fj_games(user_id, kind, mode, cost, cats) values (uid, p_kind, v_mode, v_cost, p_cats);

  return jsonb_build_object(
    'ok', true, 'mode', v_mode, 'cost', v_cost, 'credits', p.credits - v_cost, 'packs', chosen,
    'plays', fj_plays_of(uid),
    'qs', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'cat', q.cat, 'slot', q.slot, 'lv', q.lv, 'd', q.d) order by q.cat, q.slot)
                    from fj_questions q join jsonb_each(chosen) ch on ch.key = q.cat and (ch.value::text)::int = q.pack), '[]'::jsonb));
end $$;

-- forget the packs played in one category (the "من جديد" button)
create or replace function public.fj_reset_cat(p_cat text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players;
begin
  p := fj_player();
  delete from fj_plays where user_id = p.id and cat = p_cat;
  return fj_plays_of(p.id);
end $$;

-- use an activation code: at most 8 wrong tries per hour per account
create or replace function public.fj_redeem(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players; v_code text; v_games int;
begin
  p := fj_player();
  if (select count(*) from fj_redeem_fails where user_id = p.id and at > now() - interval '1 hour') >= 8 then
    return jsonb_build_object('ok', false, 'reason', 'wait', 'credits', p.credits);
  end if;
  v_code := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if v_code like 'FJ%' then v_code := substr(v_code, 3); end if;
  update fj_codes set used_by = p.id, used_at = now()
    where code = v_code and used_by is null
    returning games into v_games;
  if v_games is null then
    insert into fj_redeem_fails(user_id) values (p.id);
    return jsonb_build_object('ok', false,
      'reason', case when exists (select 1 from fj_codes where code = v_code) then 'used' else 'bad' end,
      'credits', p.credits);
  end if;
  update fj_players set credits = credits + v_games where id = p.id;
  return jsonb_build_object('ok', true, 'added', v_games, 'credits', p.credits + v_games);
end $$;

-- ---------- owner functions ----------
create or replace function public.fj_admin_make_codes(p_n int, p_games int, p_note text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare abc text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; v_out jsonb := '[]'::jsonb; i int; j int; b bytea; v text;
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  if p_n not between 1 and 200 or p_games not between 1 and 100 then raise exception 'range'; end if;
  i := 0;
  while i < p_n loop
    b := gen_random_bytes(8); v := '';
    for j in 0..7 loop v := v || substr(abc, (get_byte(b, j) % 32) + 1, 1); end loop;
    begin
      insert into fj_codes(code, games, note) values (v, p_games, nullif(trim(p_note), ''));
      v_out := v_out || to_jsonb('FJ-' || substr(v, 1, 4) || '-' || substr(v, 5, 4));
      i := i + 1;
    exception when unique_violation then null;
    end;
  end loop;
  return v_out;
end $$;

create or replace function public.fj_admin_codes() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'code', 'FJ-' || substr(c.code, 1, 4) || '-' || substr(c.code, 5, 4), 'games', c.games, 'note', c.note,
      'created', c.created_at, 'used', c.used_at, 'by', pl.email) order by c.created_at desc)
    from (select * from fj_codes order by created_at desc limit 500) c left join fj_players pl on pl.id = c.used_by), '[]'::jsonb);
end $$;

create or replace function public.fj_admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return jsonb_build_object(
    'players', (select count(*) from fj_players),
    'free_games', (select count(*) from fj_games where mode = 'free'),
    'paid_games', (select count(*) from fj_games where mode = 'paid'),
    'games_today', (select count(*) from fj_games where at > date_trunc('day', now() at time zone 'Asia/Muscat') at time zone 'Asia/Muscat'),
    'codes', (select count(*) from fj_codes),
    'codes_used', (select count(*) from fj_codes where used_by is not null),
    'questions', (select count(*) from fj_questions),
    'credits_left', (select coalesce(sum(credits), 0) from fj_players));
end $$;

-- give games by hand (customer service), by the player's Google email
create or replace function public.fj_admin_give(p_email text, p_games int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  if p_games not between -100 and 100 then raise exception 'range'; end if;
  update fj_players set credits = greatest(0, credits + p_games) where lower(email) = lower(trim(p_email)) returning credits into v;
  if v is null then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'credits', v);
end $$;

-- upload questions (from paid-questions.json, in batches)
create or replace function public.fj_admin_put_questions(p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  insert into fj_questions(id, cat, pack, slot, lv, d)
    select r->>'id', r->>'cat', (r->>'pack')::int, (r->>'slot')::int, (r->>'lv')::int, r->'d'
    from jsonb_array_elements(p_rows) r
  on conflict (id) do update set cat = excluded.cat, pack = excluded.pack, slot = excluded.slot, lv = excluded.lv, d = excluded.d;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- who may call what ----------
revoke all on function public.fj_is_admin(), public.fj_player(), public.fj_plays_of(uuid) from public, anon, authenticated;
revoke all on function public.fj_me(text), public.fj_start(text, text, text[], jsonb, text), public.fj_reset_cat(text),
  public.fj_redeem(text), public.fj_admin_make_codes(int, int, text), public.fj_admin_codes(), public.fj_admin_stats(),
  public.fj_admin_give(text, int), public.fj_admin_put_questions(jsonb) from public, anon;
grant execute on function public.fj_me(text), public.fj_start(text, text, text[], jsonb, text), public.fj_reset_cat(text),
  public.fj_redeem(text), public.fj_admin_make_codes(int, int, text), public.fj_admin_codes(), public.fj_admin_stats(),
  public.fj_admin_give(text, int), public.fj_admin_put_questions(jsonb) to authenticated;


-- ======== added 9 Dec 2026 (same as supabase/2026-12-09-money.sql) ========
-- Fenjan: sales log, gift codes and invite-a-friend (9 Dec 2026).
-- Paste all of this in Supabase > SQL Editor and press Run. Safe to run more than once.

-- ---------- codes: what was paid and what kind of code it is ----------
-- kind: sale (sold on WhatsApp), gift (bought as a gift for someone), corp (school/company/event),
--       promo (given free: competitions, influencers), service (customer service)
alter table public.fj_codes add column if not exists price numeric(8,3) not null default 0 check (price >= 0);
alter table public.fj_codes add column if not exists kind  text not null default 'sale';

-- ---------- invites ----------
alter table public.fj_players add column if not exists ref_code     text unique;
alter table public.fj_players add column if not exists referred_by  uuid references auth.users(id) on delete set null;
alter table public.fj_players add column if not exists ref_rewarded boolean not null default false;
alter table public.fj_players add column if not exists ref_count    int not null default 0;

-- the player's own invite code, made the first time it is needed
create or replace function public.fj_my_ref(uid uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare abc text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; v text; b bytea; j int; tries int := 0;
begin
  select ref_code into v from fj_players where id = uid;
  while v is null and tries < 10 loop
    b := gen_random_bytes(6); v := '';
    for j in 0..5 loop v := v || substr(abc, (get_byte(b, j) % 32) + 1, 1); end loop;
    begin
      update fj_players set ref_code = v where id = uid and ref_code is null;
    exception when unique_violation then v := null;
    end;
    select ref_code into v from fj_players where id = uid;
    tries := tries + 1;
  end loop;
  return v;
end $$;

create or replace function public.fj_me(p_device text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players;
begin
  p := fj_player();
  return jsonb_build_object(
    'email', p.email, 'credits', p.credits,
    'free', (not p.free_used) and not exists (select 1 from fj_devices where device_id = p_device),
    'lfree', (not p.lfree_used) and not exists (select 1 from fj_ldevices where device_id = p_device),
    'plays', fj_plays_of(p.id), 'admin', fj_is_admin(),
    'ref', fj_my_ref(p.id), 'refs', p.ref_count);
end $$;

-- a new player opened an invite link: remember who invited them.
-- Only for a player who has not played any game yet and was not invited before; not your own code.
create or replace function public.fj_ref_claim(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players; v_from uuid;
begin
  p := fj_player();
  if p.referred_by is not null then return jsonb_build_object('ok', false, 'reason', 'already'); end if;
  if p.free_used or exists (select 1 from fj_games where user_id = p.id) then return jsonb_build_object('ok', false, 'reason', 'old'); end if;
  select id into v_from from fj_players where ref_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if v_from is null or v_from = p.id then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  update fj_players set referred_by = v_from where id = p.id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- owner: codes with price and kind ----------
create or replace function public.fj_admin_make_codes2(p_n int, p_games int, p_note text, p_price numeric, p_kind text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare abc text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; v_out jsonb := '[]'::jsonb; i int; j int; b bytea; v text;
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  if p_n not between 1 and 200 or p_games not between 1 and 1000 then raise exception 'range'; end if;
  if coalesce(p_price, 0) < 0 or coalesce(p_price, 0) > 10000 then raise exception 'price'; end if;
  if p_kind not in ('sale', 'gift', 'corp', 'promo', 'service') then raise exception 'kind'; end if;
  i := 0;
  while i < p_n loop
    b := gen_random_bytes(8); v := '';
    for j in 0..7 loop v := v || substr(abc, (get_byte(b, j) % 32) + 1, 1); end loop;
    begin
      insert into fj_codes(code, games, note, price, kind) values (v, p_games, nullif(trim(p_note), ''), coalesce(p_price, 0), p_kind);
      v_out := v_out || to_jsonb('FJ-' || substr(v, 1, 4) || '-' || substr(v, 5, 4));
      i := i + 1;
    exception when unique_violation then null;
    end;
  end loop;
  return v_out;
end $$;

create or replace function public.fj_admin_codes() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'code', 'FJ-' || substr(c.code, 1, 4) || '-' || substr(c.code, 5, 4), 'games', c.games, 'note', c.note,
      'price', c.price, 'kind', c.kind,
      'created', c.created_at, 'used', c.used_at, 'by', pl.email) order by c.created_at desc)
    from (select * from fj_codes order by created_at desc limit 500) c left join fj_players pl on pl.id = c.used_by), '[]'::jsonb);
end $$;

-- money by month (Muscat time): every code counts when it was made, whether used or not
create or replace function public.fj_admin_sales() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return jsonb_build_object(
    'total', (select coalesce(sum(price), 0) from fj_codes),
    'refs', (select coalesce(sum(ref_count), 0) from fj_players),
    'months', coalesce((select jsonb_agg(m order by m->>'month' desc) from (
      select jsonb_build_object(
        'month', mon,
        'money', sum(price), 'codes', count(*), 'games', sum(games),
        'sale', sum(price) filter (where kind = 'sale'), 'gift', sum(price) filter (where kind = 'gift'),
        'corp', sum(price) filter (where kind = 'corp'),
        'free_codes', count(*) filter (where price = 0)) m
      from (select *, to_char(created_at at time zone 'Asia/Muscat', 'YYYY-MM') mon from fj_codes) c
      group by mon order by mon desc limit 24) t), '[]'::jsonb));
end $$;

-- ---------- start a game: same as before + the invite reward ----------
create or replace function public.fj_start(p_device text, p_kind text, p_cats text[], p_packs jsonb, p_tour text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p public.fj_players; uid uuid; v_mode text; v_cost int := 0; c text; k int; n int; want jsonb;
  chosen jsonb := '{}'::jsonb; t public.fj_tours;
begin
  p := fj_player(); uid := p.id;
  select * into p from fj_players where id = uid for update;
  if p_kind not in ('game', 'tour', 'letters') then raise exception 'kind'; end if;
  if p_device is null or length(p_device) < 8 or length(p_device) > 80 then raise exception 'device'; end if;

  if p_kind = 'letters' then
    if not p.lfree_used and not exists (select 1 from fj_ldevices where device_id = p_device) then
      update fj_players set lfree_used = true where id = uid;
      insert into fj_ldevices(device_id, user_id) values (p_device, uid) on conflict (device_id) do nothing;
      insert into fj_games(user_id, kind, mode, cost, cats) values (uid, 'letters', 'free', 0, '{}');
      return jsonb_build_object('ok', true, 'mode', 'free', 'cost', 0, 'credits', p.credits, 'qs', '[]'::jsonb);
    end if;
    if p.credits < 1 then
      return jsonb_build_object('ok', false, 'reason', 'credits', 'credits', p.credits, 'need', 1);
    end if;
    update fj_players set credits = credits - 1 where id = uid;
    insert into fj_games(user_id, kind, mode, cost, cats) values (uid, 'letters', 'paid', 1, '{}');
    return jsonb_build_object('ok', true, 'mode', 'paid', 'cost', 1, 'credits', p.credits - 1, 'qs', '[]'::jsonb);
  end if;

  if coalesce(array_length(p_cats, 1), 0) not between 1 and 6 then raise exception 'cats'; end if;

  if p_kind = 'game' and not p.free_used and not exists (select 1 from fj_devices where device_id = p_device) then
    v_mode := 'free';
  elsif p_kind = 'tour' then
    if p_tour is null or length(p_tour) > 80 then raise exception 'tour'; end if;
    select * into t from fj_tours where user_id = uid and tour_key = p_tour for update;
    if found then
      if t.matches >= 12 then return jsonb_build_object('ok', false, 'reason', 'tour_full', 'credits', p.credits); end if;
      v_mode := 'tour-match';
    else
      v_mode := 'paid'; v_cost := 2;
    end if;
  else
    v_mode := 'paid'; v_cost := 1;
  end if;

  if p.credits < v_cost then
    return jsonb_build_object('ok', false, 'reason', 'credits', 'credits', p.credits, 'need', v_cost);
  end if;

  -- choose a pack for every category
  foreach c in array p_cats loop
    select count(distinct pack) into n from fj_questions where cat = c and pack >= 0;
    if n = 0 then continue; end if;                       -- not a built-in category: the page plays it as before
    if v_mode = 'free' then
      k := 0;
    else
      want := p_packs -> c;
      if want is not null and jsonb_typeof(want) = 'number' and (want::text)::int between 0 and n - 1 then
        k := (want::text)::int;
      else
        select min(g) into k from generate_series(0, n - 1) g
          where not exists (select 1 from fj_plays where user_id = uid and cat = c and pack = g);
        if k is null then delete from fj_plays where user_id = uid and cat = c; k := 0; end if;
      end if;
    end if;
    insert into fj_plays(user_id, cat, pack) values (uid, c, k) on conflict do nothing;
    chosen := chosen || jsonb_build_object(c, k);
  end loop;

  -- charge
  if v_mode = 'free' then
    update fj_players set free_used = true where id = uid;
    insert into fj_devices(device_id, user_id) values (p_device, uid) on conflict (device_id) do nothing;
    -- invite reward: the friend who invited this player gets 1 game, once, when this player's free game starts
    -- (the free game needs a new account AND a new device, so fake accounts on one phone earn nothing). At most 20 per inviter.
    if p.referred_by is not null and not p.ref_rewarded then
      update fj_players set ref_rewarded = true where id = uid;
      update fj_players set credits = credits + 1, ref_count = ref_count + 1
        where id = p.referred_by and ref_count < 20;
    end if;
  else
    update fj_players set credits = credits - v_cost where id = uid;
  end if;
  if p_kind = 'tour' then
    insert into fj_tours(user_id, tour_key, matches) values (uid, p_tour, 1)
      on conflict (user_id, tour_key) do update set matches = fj_tours.matches + 1;
  end if;
  insert into fj_games(user_id, kind, mode, cost, cats) values (uid, p_kind, v_mode, v_cost, p_cats);

  return jsonb_build_object(
    'ok', true, 'mode', v_mode, 'cost', v_cost, 'credits', p.credits - v_cost, 'packs', chosen,
    'plays', fj_plays_of(uid),
    'qs', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'cat', q.cat, 'slot', q.slot, 'lv', q.lv, 'd', q.d) order by q.cat, q.slot)
                    from fj_questions q join jsonb_each(chosen) ch on ch.key = q.cat and (ch.value::text)::int = q.pack), '[]'::jsonb));
end $$;

-- ---------- who may call what ----------
revoke all on function public.fj_my_ref(uuid) from public, anon, authenticated;
revoke all on function public.fj_ref_claim(text), public.fj_admin_make_codes2(int, int, text, numeric, text),
  public.fj_admin_sales() from public, anon;
grant execute on function public.fj_me(text), public.fj_start(text, text, text[], jsonb, text), public.fj_ref_claim(text),
  public.fj_admin_make_codes2(int, int, text, numeric, text), public.fj_admin_codes(), public.fj_admin_sales() to authenticated;
