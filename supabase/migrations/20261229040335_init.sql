-- Everything the app stores. Only the server reads and writes these tables, over a
-- direct database connection. Row level security is on with no policies, so
-- Supabase's public Data API can't reach any of it.

-- One row per person, made when they finish account setup. user_id is the
-- Supabase Auth user's id.
create table profiles (
  user_id text primary key,
  email text,
  name text not null default '',
  -- What they are practising for, how soon their interviews are, and the
  -- language they code in: the answers from account setup.
  goal text not null default '',
  timeline text not null default '',
  language text not null default '',
  setup_done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One interview. Plain columns for what gets searched and counted; the nested
-- state the server reads and writes as a whole is JSON.
create table interviews (
  id uuid primary key default gen_random_uuid(),
  -- The owner. Every query filters on it.
  user_id text not null,
  mode text not null,
  difficulty text not null,
  language text,
  status text not null default 'created',
  problem_id text,
  wanted_problem_id text,
  channel text,
  engine text,
  phase text,
  part_index integer not null default 0,
  started_at timestamptz,
  deadline_at timestamptz,
  ended_at timestamptz,
  end_reason text,
  latest_code text,
  code_changed_at timestamptz,
  snapshot_at timestamptz,
  snapshot_due boolean not null default false,
  run_count double precision not null default 0,
  run_locked_until timestamptz,
  voice_tokens integer not null default 0,
  reply_count double precision not null default 0,
  hints_used integer not null default 0,
  latest_run jsonb,
  parts jsonb not null default '[]',
  board jsonb not null,
  director jsonb not null,
  recording jsonb not null,
  report jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interviews_user_created on interviews (user_id, created_at desc);
create index interviews_status_deadline on interviews (status, deadline_at);
create index interviews_recording_status on interviews ((recording ->> 'status'), ended_at);

-- The ordered evidence log for one interview. Reports cite these by id.
create table interview_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references interviews (id) on delete cascade,
  user_id text not null,
  -- Milliseconds from the start of the interview.
  t double precision not null,
  type text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index interview_events_session_t on interview_events (session_id, t, id);

-- Interviews one person has started on one UTC day. key is "<user id>:<yyyy-mm-dd>".
create table usage (
  key text primary key,
  count double precision not null default 0,
  created_at timestamptz not null default now()
);

-- Imported problems. parts holds each part as the importer wrote it.
create table problems (
  id text primary key,
  title text not null,
  difficulty text not null,
  topics text[] not null default '{}',
  kind text not null default 'algorithm',
  -- Null: Python and JavaScript.
  languages text[],
  -- Off the list and never picked, but old interviews on it still open.
  hidden boolean not null default false,
  parts jsonb not null
);

-- One part's hidden tests with their answers. id is "<problem id>:<part index>".
-- Kept as JSON text so large numbers come back exactly as saved.
create table problem_tests (
  id text primary key,
  tests text not null
);

alter table profiles enable row level security;
alter table interviews enable row level security;
alter table interview_events enable row level security;
alter table usage enable row level security;
alter table problems enable row level security;
alter table problem_tests enable row level security;
