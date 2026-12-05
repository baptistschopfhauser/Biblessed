-- Chapters a user has read to the last verse (for the whole-Bible progress in the profile).
create table public.read_chapters (
  user_id uuid not null references auth.users on delete cascade,
  book text not null check (book ~ '^[0-9A-Z]{3}$'),
  chapter int not null check (chapter > 0),
  read_at timestamptz not null default now(),
  primary key (user_id, book, chapter)
);

alter table public.read_chapters enable row level security;

create policy "own read chapters" on public.read_chapters
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
