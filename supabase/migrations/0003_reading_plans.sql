-- Reading plans: which plan a user follows, since when, and which days are done.
create table public.reading_plans (
  user_id uuid not null references auth.users on delete cascade,
  plan_id text not null check (plan_id ~ '^[a-z0-9]+$'),
  started date not null default current_date,
  done int[] not null default '{}',
  primary key (user_id, plan_id)
);

alter table public.reading_plans enable row level security;

create policy "own plans" on public.reading_plans
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
