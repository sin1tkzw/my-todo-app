-- タスク
create table todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  completed boolean not null default false,
  position integer not null default 0,   -- ドラッグで並べ替えた順番
  created_at timestamptz not null default now()
);

-- コメント
create table comments (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references todos on delete cascade,
  author_id uuid not null default auth.uid() references auth.users,
  author_name text not null,
  text text not null,
  created_at timestamptz not null default now()
);

-- RLS（行レベルセキュリティ）：自分のデータだけ読み書きできるようにする
alter table todos enable row level security;
alter table comments enable row level security;

create policy "自分のタスクのみ" on todos
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "自分のタスクのコメントのみ" on comments
  for all using (
    exists (select 1 from todos where todos.id = todo_id and todos.user_id = auth.uid())
  ) with check (author_id = auth.uid());

-- ログインしたユーザーにテーブルの読み書きを許可する（行の範囲は上の RLS で制限）
grant select, insert, update, delete on table public.todos to authenticated;
grant select, insert, update, delete on table public.comments to authenticated;
