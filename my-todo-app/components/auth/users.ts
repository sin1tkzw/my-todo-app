import type { User as SupabaseUser } from "@supabase/supabase-js";

export type User = {
  id: string;
  name: string;
  email: string;
};

// Supabase のユーザー情報をアプリ用の形に変換する（名前は登録時に user_metadata.name へ保存）
export function toAppUser(user: SupabaseUser): User {
  const email = user.email ?? "";
  const name =
    typeof user.user_metadata?.name === "string" && user.user_metadata.name
      ? user.user_metadata.name
      : email.split("@")[0];
  return { id: user.id, name, email };
}

// Supabase の英語エラーメッセージを日本語にする
export function authErrorMessage(message: string): string {
  if (message.includes("Invalid login credentials"))
    return "メールアドレスまたはパスワードが正しくありません";
  if (message.includes("Email not confirmed"))
    return "メールアドレスの確認が済んでいません。届いた確認メールのリンクを開いてください";
  if (message.includes("already registered"))
    return "このメールアドレスはすでに登録されています";
  if (message.includes("Password should be"))
    return "パスワードは6文字以上で入力してください";
  if (message.toLowerCase().includes("rate limit"))
    return "短時間に操作が集中しました。しばらく待ってからもう一度お試しください";
  return message;
}
