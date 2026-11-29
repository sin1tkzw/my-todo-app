"use client";

import { useState, type FormEvent } from "react";
import { LogIn } from "lucide-react";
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

type LoginScreenProps = {
  /** 失敗したときはエラーメッセージを返す */
  onLogin: (input: { email: string; password: string }) => Promise<string | null>;
  onShowSignUp: () => void;
};

export function LoginScreen({ onLogin, onShowSignUp }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const message = await onLogin({ email: email.trim(), password });
    setSubmitting(false);
    if (message) setError(message);
  };

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Todo ボード</CardTitle>
        <CardDescription>メールアドレスとパスワードでログインしてください</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-email">メールアドレス</Label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="例）suzuki@example.com"
              autoComplete="email"
              required
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-password">パスワード</Label>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              autoComplete="current-password"
              required
              className="h-10"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={!email.trim() || !password || submitting}
            className="h-10"
          >
            <LogIn />
            {submitting ? "ログイン中…" : "ログイン"}
          </Button>
        </form>

        <div className="mt-6 border-t pt-4 text-center text-sm text-muted-foreground">
          アカウントをお持ちでない方は{" "}
          <button
            type="button"
            onClick={onShowSignUp}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            新規登録
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
