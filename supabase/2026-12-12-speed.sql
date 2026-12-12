-- Fenjan V2, 12 Dec 2026: faster balance checks and game starts.
-- Paste all of this in Supabase > SQL Editor and press Run. Safe to run more than once.
--
-- fj_bonus_next() (used by fj_me on every balance check, and by fj_start for every non-welcome game)
-- looks for a player's first game with "min(at) from fj_games where user_id = ...".
-- fj_games had no index on user_id, so that read the whole games table each time, and got slower
-- with every game anyone played. This index makes it a single lookup.
create index if not exists fj_games_user_at on public.fj_games(user_id, at);

analyze public.fj_games;
