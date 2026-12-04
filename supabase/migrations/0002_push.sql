-- Web push subscriptions for the daily verse. One row per browser/device.
-- Read and written by the app (own rows only, RLS) and by scripts/send-daily-verse.mjs (secret key, bypasses RLS).

create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null references auth.users on delete cascade,
  subscription jsonb not null,
  lang text not null default 'de' check (lang in ('de', 'en')),
  translation text not null default 'allioli' check (translation in ('allioli', 'webc')),
  tz text not null default 'Europe/Berlin',
  last_sent_on date, -- local date of the last notification, so each day is sent at most once
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
