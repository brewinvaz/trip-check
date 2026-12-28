/** Runs at every start, so it only ever adds tables and columns. */
export const SCHEMA = `
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists signin_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  network_hash text not null,
  tries int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index if not exists signin_codes_email on signin_codes (email, created_at desc);
create index if not exists signin_codes_network on signin_codes (network_hash, created_at desc);
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists commutes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null,
  days int[] not null,
  starts text not null,
  ends text not null,
  steps jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists commutes_user on commutes (user_id, created_at);
alter table commutes add column if not exists remind boolean not null default false;
create table if not exists reminded (
  commute_id uuid not null references commutes on delete cascade,
  day text not null,
  sent_at timestamptz not null default now(),
  primary key (commute_id, day)
);
create table if not exists devices (
  endpoint text primary key,
  user_id uuid not null references users on delete cascade,
  session_hash text references sessions on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create table if not exists told (
  user_id uuid not null references users on delete cascade,
  alert_key text not null,
  commute_id uuid references commutes on delete cascade,
  title text not null default '',
  told_at timestamptz not null default now(),
  missed int not null default 0,
  cleared_at timestamptz,
  primary key (user_id, alert_key)
);
alter table told add column if not exists alert_id text not null default '';
create table if not exists secrets (
  name text primary key,
  value text not null
);
`;
