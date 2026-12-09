-- Fenjan: letters game in the shared balance (9 Dec 2026).
-- Paste all of this in Supabase > SQL Editor and press Run. Safe to run more than once.

alter table public.fj_players add column if not exists lfree_used boolean not null default false;
create table if not exists public.fj_ldevices (
  device_id   text primary key,
  user_id     uuid references auth.users(id) on delete set null,
  at          timestamptz not null default now()
);
alter table public.fj_ldevices enable row level security;
revoke all on public.fj_ldevices from anon, authenticated;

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
