"use client";

import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TodoApp } from "@/components/todo-app";
import { LoginScreen } from "@/components/auth/login-screen";
import { SignUpScreen, type SignUpResult } from "@/components/auth/sign-up-screen";
import { authErrorMessage, toAppUser, type User } from "@/components/auth/users";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export function AppShell() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<"login" | "signup">("login");
  const [loaded, setLoaded] = useState(false);

  // リロード時のログイン状態の復元と、ログイン・ログアウトの検知
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser((prev) => {
        const next = session?.user ? toAppUser(session.user) : null;
        // トークン更新のたびに作り直すとタスク画面が再読み込みされるので、同じユーザーなら維持する
        return prev?.id === next?.id && prev?.name === next?.name ? prev : next;
      });
      setLoaded(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const login = async ({ email, password }: { email: string; password: string }) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? authErrorMessage(error.message) : null;
  };

  const signUp = async ({
    name,
    email,
    password,
  }: {
    name: string;
    email: string;
    password: string;
  }): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (error) return { status: "error", message: authErrorMessage(error.message) };
    // メール確認が有効な設定だと session は空で、確認メールが送られる
    return data.session ? { status: "done" } : { status: "confirm-email" };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setView("login");
  };

  // ログイン状態を確認するまでは何も描画しない（ログイン画面のちらつき防止）
  if (!loaded) return null;

  if (!currentUser) {
    return (
      <div className="flex w-full justify-center pt-6 sm:pt-16">
        {view === "login" ? (
          <LoginScreen onLogin={login} onShowSignUp={() => setView("signup")} />
        ) : (
          <SignUpScreen onSignUp={signUp} onShowLogin={() => setView("login")} />
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
            aria-hidden
          >
            {currentUser.name.charAt(0)}
          </span>
          <p className="truncate text-sm sm:text-base">
            ようこそ、<span className="font-semibold">{currentUser.name}</span>
            さん
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={logout} className="shrink-0">
          <LogOut />
          ログアウト
        </Button>
      </div>
      {/* key でユーザーごとに作り直し、タスクが混ざらないようにする */}
      <TodoApp key={currentUser.id} currentUser={currentUser} />
    </div>
  );
}
