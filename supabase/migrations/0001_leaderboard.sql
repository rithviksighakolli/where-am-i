-- Friends' leaderboard. Run once in the Supabase SQL editor.
--
-- The browser holds a public key, so tables are closed to it completely (RLS on,
-- no policies). Everything goes through the four functions at the bottom, and a
-- player can only act with the secret they were given on joining.

create table public.groups (
  code       text primary key,
  created_at timestamptz not null default now()
);

create table public.players (
  id         uuid primary key default gen_random_uuid(),
  secret     uuid not null default gen_random_uuid(),
  group_code text not null references public.groups on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 16),
  created_at timestamptz not null default now()
);
create unique index players_nickname on public.players (group_code, lower(nickname));

create table public.scores (
  player_id uuid not null references public.players on delete cascade,
  mode      text not null check (mode in ('india', 'world')),
  puzzle    int  not null,
  guesses   int  check (guesses between 1 and 6),  -- null: not found
  primary key (player_id, mode, puzzle)
);

alter table public.groups  enable row level security;
alter table public.players enable row level security;
alter table public.scores  enable row level security;
revoke all on public.groups, public.players, public.scores from anon, authenticated;

-- Today's puzzle number in India, the same in both modes. Keep in step with LAUNCH in src/domain/daily.ts.
create function public.current_puzzle() returns int
language sql stable set search_path = '' as $$
  select greatest(1, (now() at time zone 'Asia/Kolkata')::date - date '2026-12-17' + 1);
$$;

create function public.join_group(p_code text, p_nickname text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_code   text := upper(trim(p_code));
  v_name   text := trim(p_nickname);
  v_player public.players;
begin
  if v_name is null or char_length(v_name) not between 2 and 16 then
    raise exception 'invalid_nickname';
  end if;
  -- Locking the group keeps the size limit exact when people join together.
  perform 1 from public.groups where code = v_code for update;
  if not found then raise exception 'group_not_found'; end if;
  if (select count(*) from public.players where group_code = v_code) >= 50 then
    raise exception 'group_full';
  end if;
  begin
    insert into public.players (group_code, nickname) values (v_code, v_name) returning * into v_player;
  exception when unique_violation then
    raise exception 'nickname_taken';
  end;
  return json_build_object('code', v_code, 'nickname', v_name, 'playerId', v_player.id, 'secret', v_player.secret);
end $$;

create function public.create_group(p_nickname text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_words text[] := array['MANGO','CHAI','LOTUS','TIGER','PEACOCK','BANYAN','MONSOON','KITE','SITAR','COCONUT'];
  v_code  text;
begin
  loop
    v_code := v_words[1 + floor(random() * 10)::int] || lpad(floor(random() * 10000)::int::text, 4, '0');
    insert into public.groups (code) values (v_code) on conflict do nothing;
    exit when found;
  end loop;
  return public.join_group(v_code, p_nickname);
end $$;

-- First result counts. Yesterday is allowed for games finished around midnight or offline.
create function public.submit_score(p_player uuid, p_secret uuid, p_mode text, p_puzzle int, p_guesses int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.players where id = p_player and secret = p_secret) then
    raise exception 'not_allowed';
  end if;
  if p_puzzle is null or p_puzzle not between public.current_puzzle() - 1 and public.current_puzzle() then
    raise exception 'wrong_day';
  end if;
  insert into public.scores (player_id, mode, puzzle, guesses) values (p_player, p_mode, p_puzzle, p_guesses) on conflict do nothing;
end $$;

create function public.get_leaderboard(p_player uuid, p_secret uuid, p_mode text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_code  text;
  v_today int := public.current_puzzle();
begin
  select group_code into v_code from public.players where id = p_player and secret = p_secret;
  if not found then raise exception 'not_allowed'; end if;
  return (
    select json_agg(
      case when r.played then json_build_object('nickname', r.nickname, 'week', r.week, 'isMe', r.me, 'today', r.today)
           else json_build_object('nickname', r.nickname, 'week', r.week, 'isMe', r.me) end
      order by r.week desc, r.today asc nulls last, r.nickname)
    from (
      select p.nickname, p.id = p_player as me,
             coalesce(sum(7 - s.guesses), 0)::int as week,
             max(s.guesses) filter (where s.puzzle = v_today) as today,
             coalesce(bool_or(s.puzzle = v_today), false) as played
      from public.players p
      left join public.scores s on s.player_id = p.id and s.mode = p_mode and s.puzzle between v_today - 6 and v_today
      where p.group_code = v_code
      group by p.id
    ) r
  );
end $$;

revoke execute on all functions in schema public from public;
-- current_puzzle is harmless to expose; the weekly keep-awake job calls it.
grant execute on function public.current_puzzle, public.create_group, public.join_group, public.submit_score, public.get_leaderboard
  to anon, authenticated;
