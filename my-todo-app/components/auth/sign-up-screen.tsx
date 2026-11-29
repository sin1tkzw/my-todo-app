"use client";

import { useState, type FormEvent } from "react";
import { MailCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type SignUpResult =
  | { status: "error"; message: string }
  /** 確認メールを送ったので、リンクを開くまでログインできない */
  | { status: "confirm-email" }
  /** そのままログインできた */
  | { status: "done" };

type SignUpScreenProps = {
  onSignUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<SignUpResult>;
  onShowLogin: () => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

export function SignUpScreen({ onSignUp, onShowLogin }: SignUpScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) return setError("名前を入力してください");
    if (!EMAIL_PATTERN.test(trimmedEmail))
      return setError("メールアドレスの形式が正しくありません");
    if (password.length < MIN_PASSWORD)
      return setError(`パスワードは${MIN_PASSWORD}文字以上で入力してください`);

    setSubmitting(true);
    const result = await onSignUp({
      name: trimmedName,
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);
    if (result.status === "error") setError(result.message);
    if (result.status === "confirm-email") setSentTo(trimmedEmail);
  };

  if (sentTo) {
    return (
      <Card className="w-full max-w-sm rounded-2xl">
        <CardHeader className="text-center">
          <MailCheck className="mx-auto h-10 w-10 text-emerald-500" aria-hidden />
          <CardTitle className="text-2xl">確認メールを送信しました</CardTitle>
          <CardDescription>
            {sentTo} に届いたメールのリンクを開くと、登録が完了します。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={onShowLogin} className="h-10 w-full">
            ログイン画面へ戻る
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">新規登録</CardTitle>
        <CardDescription>名前・メールアドレス・パスワードを入力してください</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="signup-name">名前</Label>
            <Input
              id="signup-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="例）鈴木一郎"
              autoComplete="name"
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="signup-email">メールアドレス</Label>
            <Input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="例）suzuki@example.com"
              autoComplete="email"
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="signup-password">パスワード（{MIN_PASSWORD}文字以上）</Label>
            <Input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              autoComplete="new-password"
              className="h-10"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={submitting} className="h-10">
            <UserPlus />
            {submitting ? "登録中…" : "新規登録"}
          </Button>
        </form>

        <div className="mt-6 border-t pt-4 text-center text-sm text-muted-foreground">
          すでに登録済みの方は{" "}
          <button
            type="button"
            onClick={onShowLogin}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            ログイン
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
