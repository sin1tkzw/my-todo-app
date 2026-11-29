-- 既存の todos / comments テーブルの項目と RLS の状態を確認する（読み取りのみ・何も変更しません）
select
  c.table_name   as テーブル,
  c.column_name  as 項目,
  c.data_type    as 型,
  t.rowsecurity  as rls有効
from information_schema.columns c
join pg_tables t
  on t.schemaname = c.table_schema and t.tablename = c.table_name
where c.table_schema = 'public'
  and c.table_name in ('todos', 'comments')
order by c.table_name, c.ordinal_position;
