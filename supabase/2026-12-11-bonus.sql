-- Fenjan V2, 11 Dec 2026: a free categories game every 3 months for signed-in accounts.
-- Paste all of this in Supabase > SQL Editor and press Run. Safe to run more than once.
--
-- The rule:
--   * The 3-month clock starts at the account's first game (any game: free, paid or letters).
--   * After 3 months the account has one free categories game ready. It never grows past one,
--     even if the player does not come back for years.
--   * Playing it restarts the clock: the next one is ready 3 months after that game.
--   * While the welcome free game is still waiting on this device, no extra one is added (one free game at a time).
--   * An account that never played any game gets no extra game (so empty extra accounts earn nothing).

alter table public.fj_players add column if not exists bonus_at timestamptz;   -- when the last 3-month free game was played

-- when the next 3-month free game is (or was) ready; null = the account has not played any game yet
create or replace function public.fj_bonus_next(p public.fj_players) returns timestamptz
language sql stable security definer set search_path = public as $$
  select coalesce(p.bonus_at, (select min(g.at) from fj_games g where g.user_id = p.id)) + interval '3 months';
$$;

create or replace function public.fj_bonus_ready(p public.fj_players, p_device text) returns boolean
language sql stable security definer set search_path = public as $$
  select not ((not p.free_used) and not exists (select 1 from fj_devices where device_id = p_device))   -- welcome game still waiting
     and coalesce(fj_bonus_next(p) <= now(), false);
$$;

create or replace function public.fj_me(p_device text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.fj_players; v_welcome boolean; v_bonus boolean;
begin
  p := fj_player();
  v_welcome := (not p.free_used) and not exists (select 1 from fj_devices where device_id = p_device);
  v_bonus := fj_bonus_ready(p, p_device);
  return jsonb_build_object(
    'email', p.email, 'credits', p.credits,
    'free', v_welcome or v_bonus,                 -- a free categories game is ready (welcome or 3-month)
    'bonus', v_bonus,
    'bonus_next', case when v_welcome or v_bonus then null else fj_bonus_next(p) end,
    'lfree', (not p.lfree_used) and not exists (select 1 from fj_ldevices where device_id = p_device),
    'plays', fj_plays_of(p.id), 'admin', fj_is_admin(),
    'ref', fj_my_ref(p.id), 'refs', p.ref_count);
end $$;

-- ---------- start a game: as before + the 3-month free game (mode 'bonus') ----------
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
  elsif p_kind = 'game' and fj_bonus_ready(p, p_device) then
    v_mode := 'bonus';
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

  -- choose a pack for every category (the welcome game always plays pack 0; the 3-month game picks like a paid one)
  foreach c in array p_cats loop
    select count(distinct pack) into n from fj_questions where cat = c and pack >= 0;
    if n = 0 then continue; end if;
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
    if p.referred_by is not null and not p.ref_rewarded then
      update fj_players set ref_rewarded = true where id = uid;
      update fj_players set credits = credits + 1, ref_count = ref_count + 1
        where id = p.referred_by and ref_count < 20;
    end if;
  elsif v_mode = 'bonus' then
    update fj_players set bonus_at = now() where id = uid;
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

-- ---------- owner numbers: + 3-month free games, games this month ----------
create or replace function public.fj_admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return jsonb_build_object(
    'players', (select count(*) from fj_players),
    'players_today', (select count(*) from fj_players where created_at > date_trunc('day', now() at time zone 'Asia/Muscat') at time zone 'Asia/Muscat'),
    'free_games', (select count(*) from fj_games where mode = 'free'),
    'bonus_games', (select count(*) from fj_games where mode = 'bonus'),
    'paid_games', (select count(*) from fj_games where mode = 'paid'),
    'games_today', (select count(*) from fj_games where at > date_trunc('day', now() at time zone 'Asia/Muscat') at time zone 'Asia/Muscat'),
    'games_month', (select count(*) from fj_games where at > date_trunc('month', now() at time zone 'Asia/Muscat') at time zone 'Asia/Muscat'),
    'codes', (select count(*) from fj_codes),
    'codes_used', (select count(*) from fj_codes where used_by is not null),
    'questions', (select count(*) from fj_questions),
    'credits_left', (select coalesce(sum(credits), 0) from fj_players));
end $$;

-- ---------- who may call what ----------
revoke all on function public.fj_bonus_next(public.fj_players), public.fj_bonus_ready(public.fj_players, text) from public, anon, authenticated;
grant execute on function public.fj_me(text), public.fj_start(text, text, text[], jsonb, text), public.fj_admin_stats() to authenticated;
