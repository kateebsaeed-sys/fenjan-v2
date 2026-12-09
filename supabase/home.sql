-- Fenjan V2: prices and question reports (9 Dec 2026).
-- Run once in Supabase > SQL Editor, after schema.sql. Safe to run again.
--
-- fj_prices : the packages shown on the home page, the end screen and the buy window.
--             The owner edits them from admin.html; nothing about prices is written in the website code
--             (the code only keeps a copy of today's prices to show if the server can't be reached).
-- fj_reports: "فيه خطأ في السؤال؟" reports sent from the question screen (no sign-in needed).

-- ---------- tables ----------
create table if not exists public.fj_prices (
  id         text primary key,                 -- short key, e.g. 'p3'
  name       text not null,                    -- باقة الفنجان
  games      int  not null default 0,          -- number of games (0 = open play for a season)
  price      numeric(7,3) not null,            -- in Omani rial, e.g. 0.500
  note       text not null default '',         -- one short line under the name
  badge      text not null default '',         -- e.g. «الأكثر طلباً» (empty = none)
  sort       int  not null default 0,
  active     boolean not null default true,    -- shown on the site
  updated_at timestamptz not null default now()
);

create table if not exists public.fj_reports (
  id       bigint generated always as identity primary key,
  qid      text not null,
  cat      text not null default '',
  reason   text not null,
  note     text not null default '',
  q        text not null default '',           -- question text as the players saw it
  a        text not null default '',           -- the answer shown
  device   text not null default '',
  user_id  uuid,
  status   text not null default 'new',        -- new / done
  at       timestamptz not null default now()
);
create index if not exists fj_reports_at on public.fj_reports(at desc);
create index if not exists fj_reports_device on public.fj_reports(device, at);

alter table public.fj_prices  enable row level security;
alter table public.fj_reports enable row level security;
revoke all on public.fj_prices, public.fj_reports from anon, authenticated;

-- launch packages (خطة الربح المعتمدة، 9 ديسمبر). Inserted only if missing: edits made in admin.html stay.
insert into public.fj_prices(id, name, games, price, note, badge, sort, active) values
  ('p3',  'باقة الفنجان', 3,  0.500, 'تكفي جمعة الويكند', '', 1, true),
  ('p10', 'باقة اللمة',   10, 1.500, 'للي يلعبون كل أسبوع', 'الأكثر طلباً', 2, true),
  ('p25', 'باقة المجلس',  25, 3.000, 'للمجالس والعائلات الكبيرة', 'أوفر', 3, true),
  ('ramadan', 'باقة رمضان', 0, 4.900, 'لعب مفتوح طول شهر رمضان', 'موسمية', 4, false)
on conflict (id) do nothing;

-- ---------- website functions (no sign-in needed) ----------
create or replace function public.fj_get_prices() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'games', games, 'price', price,
           'note', note, 'badge', badge) order by sort, price), '[]'::jsonb)
  from fj_prices where active
$$;

-- one report; at most 20 per device per hour and 300 per hour overall, so nobody can flood the table
create or replace function public.fj_report(p_qid text, p_cat text, p_reason text, p_note text, p_q text, p_a text, p_device text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_qid), '') = '' or coalesce(trim(p_reason), '') = '' then return jsonb_build_object('ok', false); end if;
  if (select count(*) from fj_reports where device = coalesce(p_device, '') and at > now() - interval '1 hour') >= 20
     or (select count(*) from fj_reports where at > now() - interval '1 hour') >= 300 then
    return jsonb_build_object('ok', false, 'reason', 'wait');
  end if;
  insert into fj_reports(qid, cat, reason, note, q, a, device, user_id)
  values (left(p_qid, 80), left(coalesce(p_cat, ''), 60), left(p_reason, 60), left(coalesce(p_note, ''), 500),
          left(coalesce(p_q, ''), 600), left(coalesce(p_a, ''), 300), left(coalesce(p_device, ''), 80), auth.uid());
  return jsonb_build_object('ok', true);
end $$;

-- ---------- owner functions ----------
create or replace function public.fj_admin_prices() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return coalesce((select jsonb_agg(to_jsonb(p) order by sort, price) from fj_prices p), '[]'::jsonb);
end $$;

-- add or change one package: {"id","name","games","price","note","badge","sort","active"}
create or replace function public.fj_admin_set_price(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  if coalesce(p->>'id', '') !~ '^[a-z0-9_-]{1,20}$' then raise exception 'id'; end if;
  if (p->>'price')::numeric < 0 or (p->>'games')::int < 0 then raise exception 'range'; end if;
  insert into fj_prices(id, name, games, price, note, badge, sort, active, updated_at)
  values (p->>'id', p->>'name', (p->>'games')::int, (p->>'price')::numeric, coalesce(p->>'note', ''), coalesce(p->>'badge', ''),
          coalesce((p->>'sort')::int, 0), coalesce((p->>'active')::boolean, true), now())
  on conflict (id) do update set name = excluded.name, games = excluded.games, price = excluded.price, note = excluded.note,
    badge = excluded.badge, sort = excluded.sort, active = excluded.active, updated_at = now();
  return fj_admin_prices();
end $$;

create or replace function public.fj_admin_reports(p_all boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) - 'device' - 'user_id' order by r.at desc)
    from (select * from fj_reports where p_all or status = 'new' order by at desc limit 300) r), '[]'::jsonb);
end $$;

create or replace function public.fj_admin_report_done(p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not fj_is_admin() then raise exception 'admin'; end if;
  update fj_reports set status = 'done' where id = p_id;
  return found;
end $$;

-- ---------- who may call what ----------
revoke all on function public.fj_get_prices(), public.fj_report(text, text, text, text, text, text, text),
  public.fj_admin_prices(), public.fj_admin_set_price(jsonb), public.fj_admin_reports(boolean),
  public.fj_admin_report_done(bigint) from public, anon;
grant execute on function public.fj_get_prices(), public.fj_report(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.fj_admin_prices(), public.fj_admin_set_price(jsonb), public.fj_admin_reports(boolean),
  public.fj_admin_report_done(bigint) to authenticated;
