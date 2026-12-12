create table if not exists participants (code text primary key, name text, unit text, started_at timestamptz, finished_at timestamptz, answers jsonb not null default '{}'::jsonb, score integer);
create index if not exists participants_finished_idx on participants(finished_at);
alter table participants enable row level security;
-- No public policies: server service-role access only.
