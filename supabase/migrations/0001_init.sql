-- Biblessed initial schema. Every row belongs to one user; RLS lets users see and change only their own rows.
-- verse_ref format: "<BOOK>.<chapter>.<verse>", e.g. "JOH.3.16" (book codes from constants/books.ts).

create table public.verse_marks (
  user_id uuid not null references auth.users on delete cascade,
  verse_ref text not null check (verse_ref ~ '^[0-9A-Z]{3}\.[0-9]+\.[0-9]+$'),
  kind text not null check (kind in ('like', 'bookmark')),
  created_at timestamptz not null default now(),
  primary key (user_id, verse_ref, kind)
);

create table public.reading_progress (
  user_id uuid not null references auth.users on delete cascade,
  book text not null check (book ~ '^[0-9A-Z]{3}$'),
  chapter int not null check (chapter > 0),
  verse int not null check (verse > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);

alter table public.verse_marks enable row level security;
alter table public.reading_progress enable row level security;

create policy "own marks" on public.verse_marks
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own progress" on public.reading_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
