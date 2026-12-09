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
