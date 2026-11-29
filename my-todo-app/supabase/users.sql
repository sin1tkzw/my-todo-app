-- 登録済みユーザーの一覧を表示する（読み取りのみ・何も変更しません）
select
  email                              as メールアドレス,
  raw_user_meta_data ->> 'name'      as 名前,
  email_confirmed_at is not null     as メール確認済み,
  created_at                         as 登録日時,
  last_sign_in_at                    as 最終ログイン
from auth.users
order by created_at;
