-- Physics homework platform: shared storage and logins.
-- Run once in the Supabase SQL editor. Safe to re-run: it only creates what is missing and replaces the functions.
--
-- Security model
--   * All data lives in the private "hw" schema. It is not exposed through the API, so nobody can read or write
--     the tables directly, even with the site's public key.
--   * The site can only call the hw_* functions below. Each one checks a session token before doing anything.
--   * Students log in with their number + PIN and can only read their own homework and save their own work.
--   * Teachers log in with a password (stored as a bcrypt hash) and manage classes, students and results.
--   * 8 wrong attempts on one login locks it for 10 minutes, so PINs cannot be guessed by trying them all.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists hw;
revoke all on schema hw from public;

create table if not exists hw.staff (
  login       text primary key,
  name        text not null,
  admin       boolean not null default false,
  pw_hash     text not null,
  must_change boolean not null default false,
  created     timestamptz not null default now()
);
create table if not exists hw.rows (
  coll    text not null check (coll in ('classes', 'students', 'work', 'checks', 'packs', 'custom', 'er', 'era', 'rev', 'pp')),
  key     text not null,
  data    jsonb not null,
  updated timestamptz not null default now(),
  primary key (coll, key)
);
create table if not exists hw.sessions (
  token   text primary key,
  kind    text not null check (kind in ('staff', 'student')),
  login   text not null,
  expires timestamptz not null
);
create table if not exists hw.fails (
  who   text primary key,
  n     int not null default 0,
  until timestamptz
);
create table if not exists hw.settings (
  k text primary key,
  v text not null
);
-- databases created before live extended-response questions, revision progress and past papers: allow those record types
alter table hw.rows drop constraint if exists rows_coll_check;
alter table hw.rows add constraint rows_coll_check check (coll in ('classes', 'students', 'work', 'checks', 'packs', 'custom', 'er', 'era', 'rev', 'pp'));
alter table hw.staff    enable row level security;
alter table hw.rows     enable row level security;
alter table hw.sessions enable row level security;
alter table hw.fails    enable row level security;
alter table hw.settings enable row level security;

-- one-time code needed to create the first (admin) teacher account; deleted once used
insert into hw.settings (k, v) values ('setup_code', '__SETUP_CODE__') on conflict (k) do nothing;

/* ---------------- internal helpers (not callable from the site) ---------------- */

create or replace function hw.who(p_token text, p_kind text) returns text
language plpgsql security definer set search_path = '' as $$
declare l text;
begin
  select s.login into l from hw.sessions s where s.token = p_token and s.kind = p_kind and s.expires > now();
  if l is null then raise exception 'session'; end if;
  if p_kind = 'staff' and not exists (select 1 from hw.staff t where t.login = l)
     and not (l = '_checker' and exists (select 1 from hw.settings where k = 'checker_key')) then raise exception 'session'; end if;
  return l;
end $$;

create or replace function hw.admin_who(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  if not exists (select 1 from hw.staff t where t.login = l and t.admin) then raise exception 'not_admin'; end if;
  return l;
end $$;

create or replace function hw.new_session(p_kind text, p_login text) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from hw.sessions where expires < now();
  insert into hw.sessions (token, kind, login, expires) values (t, p_kind, p_login, now() + interval '12 hours');
  return t;
end $$;

create or replace function hw.is_locked(p_who text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (select 1 from hw.fails f where f.who = p_who and f.until > now());
$$;

create or replace function hw.fail(p_who text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into hw.fails (who, n) values (p_who, 1)
  on conflict (who) do update set n = hw.fails.n + 1, until = null;
  update hw.fails set until = now() + interval '10 minutes', n = 0 where who = p_who and n >= 8;
end $$;

create or replace function hw.hash(p_pw text) returns text
language sql security definer set search_path = '' as $$
  select extensions.crypt(p_pw, extensions.gen_salt('bf', 10));
$$;

create or replace function hw.pw_ok(p_pw text, p_hash text) returns boolean
language sql security definer set search_path = '' as $$
  select p_hash is not null and p_pw is not null and extensions.crypt(p_pw, p_hash) = p_hash;
$$;

create or replace function hw.staff_me(l text) returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('login', t.login, 'name', t.name, 'admin', t.admin, 'mustChange', t.must_change)
  from hw.staff t where t.login = l;
$$;

-- everything one student may see: their own record (without the PIN), their classes,
-- the homework set for them, and their own work. Never other students' work or Claude's check results.
create or replace function hw.student_payload(l text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me jsonb; cls text[]; hws text[];
begin
  select r.data - 'pin' into me from hw.rows r where r.coll = 'students' and r.key = l;
  if me is null then raise exception 'session'; end if;
  select coalesce(array_agg(x), '{}') into cls from jsonb_array_elements_text(coalesce(me -> 'classIds', '[]'::jsonb)) x;
  select coalesce(array_agg(distinct e.key), '{}') into hws
    from hw.rows r, jsonb_each(coalesce(r.data -> 'assigned', '{}'::jsonb)) e
   where r.coll = 'classes' and r.key = any (cls)
     and (e.value -> 'only' is null or jsonb_typeof(e.value -> 'only') <> 'array' or e.value -> 'only' ? l);
  return jsonb_build_object('login', l, 'now', now(), 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('c', r.coll, 'k', r.key, 'd', case when r.coll = 'students' then r.data - 'pin' else r.data end))
      from hw.rows r
     where (r.coll = 'students' and r.key = l)
        or (r.coll = 'classes' and r.key = any (cls))
        or (r.coll = 'work' and left(r.key, length(l) + 1) = l || '|')
        or (r.coll = 'rev' and r.key = l)
        or (r.coll = 'pp' and left(r.key, length(l) + 1) = l || '|')
        or (r.coll in ('packs', 'custom') and r.key = any (hws))), '[]'::jsonb));
end $$;

-- exam settings for one homework from the student's class (null if it isn't a timed exam)
create or replace function hw.exam_for(l text, p_hw text) returns jsonb
language sql security definer set search_path = '' as $$
  select c.data -> 'assigned' -> p_hw -> 'exam'
    from hw.rows s, hw.rows c
   where s.coll = 'students' and s.key = l and c.coll = 'classes'
     and c.key in (select jsonb_array_elements_text(coalesce(s.data -> 'classIds', '[]'::jsonb)))
     and jsonb_typeof(c.data -> 'assigned' -> p_hw -> 'exam') = 'object'
   limit 1;
$$;

-- a part's black (pre-mark-scheme) strokes; green strokes and stamps are left out
create or replace function hw.black(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(e order by i), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p -> 'strokes') = 'array' then p -> 'strokes' else '[]'::jsonb end) with ordinality t(e, i)
   where e ->> 't' is null and coalesce(e ->> 'c', '') <> 'g';
$$;

-- true if any typed answer or black drawing differs between two copies of a student's work
create or replace function hw.answers_changed(o jsonb, n jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select exists (select 1 from jsonb_each(case when jsonb_typeof(n -> 'parts') = 'object' then n -> 'parts' else '{}'::jsonb end) e
     where coalesce(e.value ->> 'text', '') <> coalesce(o -> 'parts' -> e.key ->> 'text', '')
        or hw.black(e.value) <> hw.black(o -> 'parts' -> e.key));
$$;

/* ---------------- functions the site calls ---------------- */

create or replace function public.hw_status() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('hasStaff', exists (select 1 from hw.staff));
$$;

create or replace function public.hw_logout(p_token text) returns jsonb
language sql security definer set search_path = '' as $$
  delete from hw.sessions where token = p_token;
  select jsonb_build_object('ok', true);
$$;

-- students -------------------------------------------------------------

create or replace function public.hw_student_login(p_login text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := lower(trim(coalesce(p_login, ''))); w text := 'student:' || lower(trim(coalesce(p_login, ''))); pin text;
begin
  if hw.is_locked(w) then return jsonb_build_object('error', 'locked'); end if;
  select r.data ->> 'pin' into pin from hw.rows r where r.coll = 'students' and r.key = l;
  if pin is null or pin is distinct from trim(coalesce(p_pin, '')) then
    perform hw.fail(w);
    return jsonb_build_object('error', 'bad_login');
  end if;
  delete from hw.fails where who = w;
  return jsonb_build_object('token', hw.new_session('student', l)) || hw.student_payload(l);
end $$;

create or replace function public.hw_student_load(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return hw.student_payload(hw.who(p_token, 'student'));
end $$;

create or replace function public.hw_student_save(p_token text, p_hw text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student'); ex jsonb; old jsonb; st timestamptz; en timestamptz;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'bad_data'; end if;
  if octet_length(p_data::text) > 4000000 then raise exception 'too_big'; end if;
  if not exists (
    select 1 from hw.rows s, hw.rows c
     where s.coll = 'students' and s.key = l
       and c.coll = 'classes' and c.key in (select jsonb_array_elements_text(coalesce(s.data -> 'classIds', '[]'::jsonb)))
       and c.data -> 'assigned' ? p_hw
       and (c.data -> 'assigned' -> p_hw -> 'only' is null
            or jsonb_typeof(c.data -> 'assigned' -> p_hw -> 'only') <> 'array'
            or c.data -> 'assigned' -> p_hw -> 'only' ? l)) then
    raise exception 'not_assigned';
  end if;
  -- timed exams: the clock is the server's, and answers can't change once time is up
  ex := hw.exam_for(l, p_hw);
  if ex is not null then
    select r.data into old from hw.rows r where r.coll = 'work' and r.key = l || '|' || p_hw;
    old := coalesce(old, '{}'::jsonb);
    st := (old -> 'exam' ->> 'started')::timestamptz;
    en := (old -> 'exam' ->> 'ends')::timestamptz;
    if st is null then
      p_data := p_data - 'exam';
    else   -- keep the server's start and end; the page may only add page-leave records and when it finished
      p_data := jsonb_set(p_data, '{exam}', (old -> 'exam')
        || jsonb_build_object('leaves', coalesce(p_data -> 'exam' -> 'leaves', old -> 'exam' -> 'leaves', '[]'::jsonb))
        || case when p_data -> 'exam' ? 'finished' then jsonb_build_object('finished', p_data -> 'exam' -> 'finished') else '{}'::jsonb end);
    end if;
    if (st is null or now() > en + interval '90 seconds') and hw.answers_changed(old, p_data) then
      raise exception 'time_up';
    end if;
    if now() < (ex ->> 'closes')::timestamptz and exists (
         select 1 from jsonb_each(case when jsonb_typeof(p_data -> 'parts') = 'object' then p_data -> 'parts' else '{}'::jsonb end) e
          where jsonb_typeof(e.value -> 'mark') = 'number' and (e.value -> 'mark') is distinct from (old -> 'parts' -> e.key -> 'mark')) then
      raise exception 'marks_closed';
    end if;
  end if;
  insert into hw.rows (coll, key, data) values ('work', l || '|' || p_hw, p_data)
  on conflict (coll, key) do update set data = excluded.data, updated = now();
  return jsonb_build_object('ok', true);
end $$;

-- revision progress ('rev' row, key = student login): which notes they have read, simulations tried, flashcards known and
-- practice questions self-marked in the revision pages. Only the student writes it; teachers read it in their class view.
create or replace function public.hw_rev_save(p_token text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student');
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'bad_data'; end if;
  if octet_length(p_data::text) > 300000 then raise exception 'too_big'; end if;
  insert into hw.rows (coll, key, data) values ('rev', l, p_data)
  on conflict (coll, key) do update set data = excluded.data, updated = now();
  return jsonb_build_object('ok', true);
end $$;

-- past paper attempts ('pp' rows, key = student login | paper id such as p1-2024): the student's answers, drawings and
-- self-marks for one practice paper. Only the student writes them; a null p_data clears that paper (Start again).
create or replace function public.hw_pp_save(p_token text, p_paper text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student');
begin
  if p_paper is null or p_paper !~ '^p[123]-[a-z0-9]{1,12}$' then raise exception 'bad_paper'; end if;
  if p_data is null or jsonb_typeof(p_data) = 'null' then
    delete from hw.rows where coll = 'pp' and key = l || '|' || p_paper;
    return jsonb_build_object('ok', true);
  end if;
  if jsonb_typeof(p_data) <> 'object' then raise exception 'bad_data'; end if;
  if octet_length(p_data::text) > 2000000 then raise exception 'too_big'; end if;
  insert into hw.rows (coll, key, data) values ('pp', l || '|' || p_paper, p_data)
  on conflict (coll, key) do update set data = excluded.data, updated = now();
  return jsonb_build_object('ok', true);
end $$;

-- start a timed exam: the server records the start time and works out the end, including the student's extra time
create or replace function public.hw_exam_start(p_token text, p_hw text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student'); ex jsonb; extra numeric; old jsonb; st timestamptz; en timestamptz;
begin
  ex := hw.exam_for(l, p_hw);
  if ex is null then return jsonb_build_object('error', 'not_exam'); end if;
  if now() < (ex ->> 'opens')::timestamptz then return jsonb_build_object('error', 'not_open'); end if;
  select r.data into old from hw.rows r where r.coll = 'work' and r.key = l || '|' || p_hw;
  if old -> 'exam' ->> 'started' is not null then
    return jsonb_build_object('started', old -> 'exam' -> 'started', 'ends', old -> 'exam' -> 'ends', 'now', now());
  end if;
  if now() >= (ex ->> 'closes')::timestamptz then return jsonb_build_object('error', 'closed'); end if;
  select coalesce(nullif(r.data ->> 'extraTime', '')::numeric, 0) into extra from hw.rows r where r.coll = 'students' and r.key = l;
  st := now();
  en := least(st + make_interval(secs => (ex ->> 'minutes')::numeric * 60 * (1 + coalesce(extra, 0) / 100)), (ex ->> 'closes')::timestamptz);
  insert into hw.rows (coll, key, data)
  values ('work', l || '|' || p_hw, jsonb_build_object('parts', '{}'::jsonb, 'submitted', null, 'exam', jsonb_build_object('started', st, 'ends', en, 'leaves', '[]'::jsonb)))
  on conflict (coll, key) do update
    set data = hw.rows.data || jsonb_build_object('exam', jsonb_build_object('started', st, 'ends', en, 'leaves', coalesce(hw.rows.data -> 'exam' -> 'leaves', '[]'::jsonb))), updated = now();
  return jsonb_build_object('started', st, 'ends', en, 'now', now());
end $$;

-- live extended-response questions ---------------------------------------
-- 'er' rows hold a question the teacher set for one class (key = task id). 'era' rows hold one student's answer and the
-- peer reviews of it (key = task id | student login). Claude's marking is a 'checks' row with the same key.
-- Students never read these rows directly: hw_er_load gives each student their own answer, the anonymous answers they
-- have been dealt to mark, and (only once the teacher returns the work) the reviews of their own answer without names.

-- the task, if it was set for one of this student's classes
create or replace function hw.er_task_for(l text, p_task text) returns jsonb
language sql security definer set search_path = '' as $$
  select t.data from hw.rows t, hw.rows s
   where t.coll = 'er' and t.key = p_task and s.coll = 'students' and s.key = l
     and coalesce(s.data -> 'classIds', '[]'::jsonb) ? (t.data ->> 'cls');
$$;

-- what one student may see of one task
create or replace function hw.er_view(l text, t jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare id text := t ->> 'id'; mine jsonb; sub boolean; ret boolean := (t ->> 'returned') is not null;
        jobs jsonb := '[]'::jsonb; rd record; author text; ans jsonb; rev jsonb; res jsonb;
begin
  select x.data into mine from hw.rows x where x.coll = 'era' and x.key = id || '|' || l;
  sub := (mine ->> 'submitted') is not null;
  for rd in select e.value as v, (e.ordinality - 1)::int as i
              from jsonb_array_elements(case when jsonb_typeof(t -> 'rounds') = 'array' then t -> 'rounds' else '[]'::jsonb end) with ordinality e loop
    author := rd.v -> 'pairs' ->> l;
    if author is not null then
      ans := null; rev := null;
      select x.data into ans from hw.rows x where x.coll = 'era' and x.key = id || '|' || author;
      select v into rev from jsonb_array_elements(coalesce(ans -> 'reviews', '[]'::jsonb)) v
       where v ->> 'by' = l and (v ->> 'round')::int = rd.i limit 1;
      jobs := jobs || jsonb_build_array(jsonb_build_object('round', rd.i, 'text', coalesce(ans ->> 'text', ''), 'done', rev - 'by'));
    end if;
  end loop;
  res := (t - 'rounds' - 'ms' - 'look' - 'exemplar' - 'by' - 'claude')
      || jsonb_build_object('mine', case when mine is null then null else mine - 'reviews' end, 'jobs', jobs);
  -- the mark scheme, things to look for and exemplar only appear once this student has handed in and has marking to do or has it back
  if sub and (ret or jsonb_array_length(jobs) > 0) then
    res := res || jsonb_build_object('ms', t -> 'ms', 'look', t -> 'look', 'exemplar', t -> 'exemplar');
  end if;
  if sub and ret then
    res := res || jsonb_build_object('reviews', (select coalesce(jsonb_agg(v - 'by' order by (v ->> 'round')::int, v ->> 'at'), '[]'::jsonb)
                                                    from jsonb_array_elements(coalesce(mine -> 'reviews', '[]'::jsonb)) v));
  end if;
  if sub and coalesce((t ->> 'claudeOut')::boolean, false) then
    res := res || jsonb_build_object('claude', (select c.data - 'sig' from hw.rows c where c.coll = 'checks' and c.key = id || '|' || l));
  end if;
  return res;
end $$;

create or replace function public.hw_er_load(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student');
begin
  return jsonb_build_object('now', now(), 'tasks', coalesce((
    select jsonb_agg(hw.er_view(l, t.data) order by t.data ->> 'created' desc)
      from hw.rows t, hw.rows s
     where t.coll = 'er' and s.coll = 'students' and s.key = l
       and coalesce(s.data -> 'classIds', '[]'::jsonb) ? (t.data ->> 'cls')), '[]'::jsonb));
end $$;

-- save a draft (p_final false) or hand the answer in (p_final true). Once handed in it cannot be changed.
create or replace function public.hw_er_submit(p_token text, p_task text, p_text text, p_hints jsonb, p_final boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student'); t jsonb := hw.er_task_for(l, p_task); old jsonb; nw jsonb;
begin
  if t is null then raise exception 'not_assigned'; end if;
  if length(coalesce(p_text, '')) > 8000 then raise exception 'too_big'; end if;
  select x.data into old from hw.rows x where x.coll = 'era' and x.key = p_task || '|' || l for update;
  if (old ->> 'submitted') is not null then return jsonb_build_object('error', 'submitted'); end if;
  if coalesce(t ->> 'stage', 'open') <> 'open' then return jsonb_build_object('error', 'closed'); end if;
  if coalesce(p_final, false) and length(trim(coalesce(p_text, ''))) < 1 then return jsonb_build_object('error', 'empty'); end if;
  nw := coalesce(old, '{}'::jsonb) || jsonb_build_object('text', coalesce(p_text, ''),
          'hints', case when jsonb_typeof(p_hints) = 'array' then p_hints else '[]'::jsonb end,
          'started', coalesce(old -> 'started', to_jsonb(now())), 'saved', now(),
          'submitted', case when coalesce(p_final, false) then to_jsonb(now()) else null end);
  insert into hw.rows (coll, key, data) values ('era', p_task || '|' || l, nw)
  on conflict (coll, key) do update set data = excluded.data, updated = now();
  return jsonb_build_object('ok', true, 'submitted', nw -> 'submitted');
end $$;

-- a peer review of the answer this student was dealt in one round. The server works out whose answer it is.
create or replace function public.hw_er_review(p_token text, p_task text, p_round int, p_review jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'student'); t jsonb := hw.er_task_for(l, p_task); author text; ans jsonb; rv jsonb; mk int;
begin
  if t is null then raise exception 'not_assigned'; end if;
  if p_review is null or jsonb_typeof(p_review) <> 'object' or octet_length(p_review::text) > 20000 then raise exception 'bad_data'; end if;
  if p_round is null or p_round < 0 then return jsonb_build_object('error', 'not_yours'); end if;      -- a negative index would count from the end
  author := t -> 'rounds' -> p_round -> 'pairs' ->> l;
  if author is null then return jsonb_build_object('error', 'not_yours'); end if;
  if (t ->> 'returned') is not null then return jsonb_build_object('error', 'closed'); end if;
  select x.data into ans from hw.rows x where x.coll = 'era' and x.key = p_task || '|' || author for update;
  if ans is null then return jsonb_build_object('error', 'not_yours'); end if;
  -- the answers were dealt again while this student was marking: don't attach their marking to a different answer
  if p_review ? 'of' and (p_review ->> 'of') is distinct from coalesce(ans ->> 'text', '') then return jsonb_build_object('error', 'moved'); end if;
  mk := greatest(0, least(coalesce((t ->> 'marks')::int, 0), coalesce(round((p_review ->> 'mark')::numeric)::int, 0)));
  rv := jsonb_build_object('by', l, 'round', p_round, 'mark', mk,
          'ticks', case when jsonb_typeof(p_review -> 'ticks') = 'array' then p_review -> 'ticks' else '[]'::jsonb end,
          'look', case when jsonb_typeof(p_review -> 'look') = 'array' then p_review -> 'look' else '[]'::jsonb end,
          'www', left(coalesce(p_review ->> 'www', ''), 1500), 'ebi', left(coalesce(p_review ->> 'ebi', ''), 1500), 'at', now());
  ans := jsonb_set(ans, '{reviews}', (select coalesce(jsonb_agg(v), '[]'::jsonb) from jsonb_array_elements(coalesce(ans -> 'reviews', '[]'::jsonb)) v
                                       where not (v ->> 'by' = l and (v ->> 'round')::int = p_round)) || jsonb_build_array(rv));
  update hw.rows set data = ans, updated = now() where coll = 'era' and key = p_task || '|' || author;
  return jsonb_build_object('ok', true);
end $$;

-- teacher's live view of one task: the answers, reviews and Claude's marking, without reloading everything else
create or replace function public.hw_er_staff(p_token text, p_task text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  return jsonb_build_object('now', now(), 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('c', r.coll, 'k', r.key, 'd', r.data)) from hw.rows r
     where (r.coll = 'er' and r.key = p_task)
        or (r.coll in ('era', 'checks') and left(r.key, length(p_task) + 1) = p_task || '|')), '[]'::jsonb));
end $$;

-- delete a task with every answer, review and Claude mark that belongs to it
create or replace function public.hw_er_remove(p_token text, p_task text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  if l = '_checker' or coalesce(p_task, '') not like 'ER.%' then raise exception 'not_allowed'; end if;
  delete from hw.rows r where (r.coll = 'er' and r.key = p_task)
     or (r.coll in ('era', 'checks') and left(r.key, length(p_task) + 1) = p_task || '|');
  return jsonb_build_object('ok', true);
end $$;

-- teachers -------------------------------------------------------------

create or replace function public.hw_setup_admin(p_code text, p_login text, p_name text, p_pw text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := lower(trim(coalesce(p_login, '')));
begin
  if exists (select 1 from hw.staff) then return jsonb_build_object('error', 'exists'); end if;
  if hw.is_locked('setup') then return jsonb_build_object('error', 'locked'); end if;
  if p_code is null or p_code is distinct from (select v from hw.settings where k = 'setup_code') then
    perform hw.fail('setup');
    return jsonb_build_object('error', 'bad_code');
  end if;
  if length(coalesce(p_pw, '')) < 8 then return jsonb_build_object('error', 'short'); end if;
  if l = '' or coalesce(trim(p_name), '') = '' then return jsonb_build_object('error', 'bad_name'); end if;
  insert into hw.staff (login, name, admin, pw_hash) values (l, trim(p_name), true, hw.hash(p_pw));
  delete from hw.settings where k = 'setup_code';
  return jsonb_build_object('token', hw.new_session('staff', l));
end $$;

create or replace function public.hw_staff_login(p_login text, p_pw text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := lower(trim(coalesce(p_login, ''))); w text := 'staff:' || lower(trim(coalesce(p_login, ''))); h text;
begin
  if hw.is_locked(w) then return jsonb_build_object('error', 'locked'); end if;
  select t.pw_hash into h from hw.staff t where t.login = l;
  if not hw.pw_ok(p_pw, h) then
    perform hw.fail(w);
    return jsonb_build_object('error', 'bad_login');
  end if;
  delete from hw.fails where who = w;
  return jsonb_build_object('token', hw.new_session('staff', l));
end $$;

create or replace function public.hw_staff_load(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  return jsonb_build_object(
    'me', hw.staff_me(l),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('login', t.login, 'name', t.name, 'admin', t.admin,
                         'mustChange', t.must_change, 'created', extract(epoch from t.created) * 1000)) from hw.staff t), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('c', r.coll, 'k', r.key, 'd', r.data)) from hw.rows r), '[]'::jsonb));
end $$;

-- The teacher view used to fetch everything in one response (hw_staff_load). Once students' saved work passed a few MB
-- that took longer than the API allows, so teachers couldn't load their classes. Instead the page now asks for a
-- small index of every record with when it last changed, then fetches only what is new or changed, in batches.

-- every change to a record stamps when it happened, whichever function made it
create or replace function hw.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated := now();
  return new;
end $$;
drop trigger if exists rows_touch on hw.rows;
create trigger rows_touch before update on hw.rows for each row execute function hw.touch();

-- the teacher's index: who they are, the staff list, and for every record its collection, key, a change stamp and a size estimate
create or replace function public.hw_staff_index(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  return jsonb_build_object(
    'me', hw.staff_me(l),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('login', t.login, 'name', t.name, 'admin', t.admin,
                         'mustChange', t.must_change, 'created', extract(epoch from t.created) * 1000)) from hw.staff t), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_array(r.coll, r.key, (extract(epoch from r.updated) * 1000000)::bigint::text, pg_column_size(r.data) * 2))
                        from hw.rows r), '[]'::jsonb));
end $$;

-- Students' drawings make up almost all of the stored data, so the teacher page first loads every piece of work
-- without them ("lite": each part's strokes become [] plus inkN, the number of strokes left out, and the row gets
-- _lite: true) and fetches the drawings only for the work it is about to show.
create or replace function hw.work_lite(d jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when exists (select 1 from jsonb_each(case when jsonb_typeof(d -> 'parts') = 'object' then d -> 'parts' else '{}'::jsonb end) e(k, v)
                           where jsonb_typeof(v -> 'strokes') = 'array' and jsonb_array_length(v -> 'strokes') > 0)
    then jsonb_set(d, '{parts}', (select jsonb_object_agg(k, case when jsonb_typeof(v -> 'strokes') = 'array' and jsonb_array_length(v -> 'strokes') > 0
                                                              then v || jsonb_build_object('strokes', '[]'::jsonb, 'inkN', jsonb_array_length(v -> 'strokes'))
                                                              else v end)
                                   from jsonb_each(d -> 'parts') e(k, v))) || '{"_lite": true}'::jsonb
    else d end
$$;
-- a lite piece of work saved back by the teacher page keeps the drawings already stored
create or replace function hw.work_merge(n jsonb, o jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when coalesce(n ->> '_lite', '') <> 'true' then n
    else jsonb_set(n - '_lite', '{parts}', coalesce((select jsonb_object_agg(k, case when v ? 'inkN'
                                                                  then (v - 'inkN') || jsonb_build_object('strokes', coalesce(o #> array['parts', k, 'strokes'], '[]'::jsonb))
                                                                  else v end)
                                                   from jsonb_each(case when jsonb_typeof(n -> 'parts') = 'object' then n -> 'parts' else '{}'::jsonb end) e(k, v)), '{}'::jsonb))
    end
$$;

-- the records for a list of [collection, key] pairs (the page asks for about 1 MB at a time); p_lite leaves out drawings
drop function if exists public.hw_staff_rows(text, jsonb);
create or replace function public.hw_staff_rows(p_token text, p_keys jsonb, p_lite boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  if jsonb_typeof(p_keys) <> 'array' or jsonb_array_length(p_keys) > 500 then raise exception 'bad_keys'; end if;
  return coalesce((select jsonb_agg(jsonb_build_array(r.coll, r.key, (extract(epoch from r.updated) * 1000000)::bigint::text,
                                                      case when p_lite and r.coll = 'work' then hw.work_lite(r.data) else r.data end))
                     from hw.rows r join jsonb_array_elements(p_keys) x on r.coll = x ->> 0 and r.key = x ->> 1), '[]'::jsonb);
end $$;

create or replace function public.hw_staff_sync(p_token text, p_put jsonb, p_del jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff');
begin
  -- the overnight checker may only write check results
  if l = '_checker' and (exists (select 1 from jsonb_array_elements(coalesce(p_put, '[]'::jsonb)) x where x ->> 'c' <> 'checks')
                         or jsonb_array_length(coalesce(p_del, '[]'::jsonb)) > 0) then
    raise exception 'not_allowed';
  end if;
  insert into hw.rows (coll, key, data)
  select x ->> 'c', x ->> 'k', case when x ->> 'c' = 'work' then hw.work_merge(x -> 'd', o.data) else x -> 'd' end
    from jsonb_array_elements(coalesce(p_put, '[]'::jsonb)) x
    left join hw.rows o on o.coll = x ->> 'c' and o.key = x ->> 'k'
   where x ->> 'c' not in ('era', 'rev', 'pp')      -- students' extended-response answers, revision progress and past paper attempts are only written by their own functions
  on conflict (coll, key) do update set data = excluded.data, updated = now();
  delete from hw.rows r using jsonb_array_elements(coalesce(p_del, '[]'::jsonb)) x
   where r.coll = x ->> 'c' and r.key = x ->> 'k';
  -- removing a student removes their past paper attempts too
  delete from hw.rows r using jsonb_array_elements(coalesce(p_del, '[]'::jsonb)) x
   where x ->> 'c' = 'students' and r.coll = 'pp' and left(r.key, length(x ->> 'k') + 1) = (x ->> 'k') || '|';
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.hw_staff_password(p_token text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := hw.who(p_token, 'staff'); t record;
begin
  select * into t from hw.staff where login = l;
  if not t.must_change and not hw.pw_ok(p_old, t.pw_hash) then return jsonb_build_object('error', 'bad_password'); end if;
  if length(coalesce(p_new, '')) < 8 then return jsonb_build_object('error', 'short'); end if;
  update hw.staff set pw_hash = hw.hash(p_new), must_change = false where login = l;
  delete from hw.sessions where kind = 'staff' and login = l and token <> p_token;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.hw_staff_create(p_token text, p_login text, p_name text, p_pw text, p_admin boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me text := hw.admin_who(p_token); l text := lower(trim(coalesce(p_login, '')));
begin
  if l = '' or coalesce(trim(p_name), '') = '' then return jsonb_build_object('error', 'bad_name'); end if;
  if length(coalesce(p_pw, '')) < 8 then return jsonb_build_object('error', 'short'); end if;
  if exists (select 1 from hw.staff where login = l) then return jsonb_build_object('error', 'exists'); end if;
  insert into hw.staff (login, name, admin, pw_hash, must_change) values (l, trim(p_name), coalesce(p_admin, false), hw.hash(p_pw), true);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.hw_staff_reset(p_token text, p_login text, p_pw text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me text := hw.admin_who(p_token);
begin
  if length(coalesce(p_pw, '')) < 8 then return jsonb_build_object('error', 'short'); end if;
  update hw.staff set pw_hash = hw.hash(p_pw), must_change = true where login = p_login;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  delete from hw.sessions where kind = 'staff' and login = p_login;
  delete from hw.fails where who = 'staff:' || p_login;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.hw_staff_set_admin(p_token text, p_login text, p_admin boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me text := hw.admin_who(p_token);
begin
  if p_login = me then return jsonb_build_object('error', 'self'); end if;
  if not p_admin and (select count(*) from hw.staff where admin and login <> p_login) = 0 then
    return jsonb_build_object('error', 'last_admin');
  end if;
  update hw.staff set admin = p_admin where login = p_login;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.hw_staff_delete(p_token text, p_login text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me text := hw.admin_who(p_token);
begin
  if p_login = me then return jsonb_build_object('error', 'self'); end if;
  delete from hw.staff where login = p_login;
  delete from hw.sessions where kind = 'staff' and login = p_login;
  return jsonb_build_object('ok', true);
end $$;

-- overnight checker: Claude's scheduled check logs in with a long secret key (stored only in hw.settings
-- and in the scheduled task). It can read everything a teacher can, and write only check results.
create or replace function public.hw_checker_login(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k text := (select v from hw.settings where k = 'checker_key');
begin
  if hw.is_locked('checker') then return jsonb_build_object('error', 'locked'); end if;
  if k is null or length(k) < 24 or p_key is distinct from k then
    perform hw.fail('checker');
    return jsonb_build_object('error', 'bad_key');
  end if;
  delete from hw.fails where who = 'checker';
  return jsonb_build_object('token', hw.new_session('staff', '_checker'));
end $$;

/* ---------------- permissions ---------------- */

revoke all on all tables in schema hw from public;
revoke execute on all functions in schema hw from public;
do $$
declare f text;
begin
  foreach f in array array[
    'hw_status()', 'hw_logout(text)',
    'hw_student_login(text, text)', 'hw_student_load(text)', 'hw_student_save(text, text, jsonb)',
    'hw_setup_admin(text, text, text, text)', 'hw_staff_login(text, text)', 'hw_staff_load(text)', 'hw_staff_index(text)', 'hw_staff_rows(text, jsonb, boolean)',
    'hw_staff_sync(text, jsonb, jsonb)', 'hw_staff_password(text, text, text)',
    'hw_staff_create(text, text, text, text, boolean)', 'hw_staff_reset(text, text, text)',
    'hw_staff_set_admin(text, text, boolean)', 'hw_staff_delete(text, text)', 'hw_checker_login(text)', 'hw_exam_start(text, text)',
    'hw_er_load(text)', 'hw_er_submit(text, text, text, jsonb, boolean)', 'hw_er_review(text, text, integer, jsonb)',
    'hw_er_staff(text, text)', 'hw_er_remove(text, text)', 'hw_rev_save(text, jsonb)', 'hw_pp_save(text, text, jsonb)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
