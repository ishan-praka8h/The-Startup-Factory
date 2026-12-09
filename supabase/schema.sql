-- Run in the Supabase SQL editor. Stores founders' ideas, so tell users and keep it private.
create table if not exists idea_analyses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  idea text not null,
  reply text not null,
  model text
);
-- RLS on with no policies: only the server's service-role key can read/write.
alter table idea_analyses enable row level security;
