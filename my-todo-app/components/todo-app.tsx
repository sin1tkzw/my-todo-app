"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KanbanColumn } from "@/components/kanban/kanban-column";
import { TaskCardView } from "@/components/kanban/task-card";
import {
  COLUMNS,
  isColumnId,
  type Comment,
  type Todo,
} from "@/components/kanban/types";
import type { User } from "@/components/auth/users";
import { createClient } from "@/lib/supabase/client";

type TodoAppProps = {
  /** コメントの投稿者になるログイン中のユーザー */
  currentUser: User;
};

const supabase = createClient();

// Supabase の行（スネークケース）をアプリの型に変換する
type CommentRow = {
  id: string;
  author_id: string;
  author_name: string;
  text: string;
  created_at: string;
};
type TodoRow = {
  id: string;
  text: string;
  completed: boolean;
  position: number;
  created_at: string;
  comments: CommentRow[];
};

const toComment = (row: CommentRow): Comment => ({
  id: row.id,
  authorId: row.author_id,
  authorName: row.author_name,
  text: row.text,
  createdAt: Date.parse(row.created_at),
});

const toTodo = (row: TodoRow): Todo => ({
  id: row.id,
  text: row.text,
  completed: row.completed,
  createdAt: Date.parse(row.created_at),
  comments: (row.comments ?? []).map(toComment),
});

/** データベースに保存済みの「完了状態」と「並び順」 */
type SavedState = { completed: boolean; position: number };

export function TodoApp({ currentUser }: TodoAppProps) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const saved = useRef(new Map<string, SavedState>());

  const fail = useCallback(
    (message: string) => (e: { message: string } | null) => {
      if (e) setError(`${message}（${e.message}）`);
    },
    [],
  );

  // Supabase からタスクとコメントを読み込む
  useEffect(() => {
    let cancelled = false;
    supabase
      .from("todos")
      .select("id, text, completed, position, created_at, comments(*)")
      .order("position")
      .order("created_at")
      .order("created_at", { referencedTable: "comments" })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          fail("タスクを読み込めませんでした")(error);
        } else {
          const rows = data as TodoRow[];
          const list = rows.map(toTodo);
          saved.current = new Map(
            rows.map((r) => [r.id, { completed: r.completed, position: r.position }]),
          );
          setTodos(list);
        }
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fail]);

  // 追加・完了切り替え・並べ替えのあと、変わったタスクだけ保存する（ドラッグ中は保存しない）
  useEffect(() => {
    if (!loaded || activeId !== null) return;
    const changed = todos
      .map((t, position) => ({ id: t.id, text: t.text, completed: t.completed, position }))
      .filter((row) => {
        const prev = saved.current.get(row.id);
        return !prev || prev.completed !== row.completed || prev.position !== row.position;
      });
    if (changed.length === 0) return;
    for (const row of changed) {
      saved.current.set(row.id, { completed: row.completed, position: row.position });
    }
    supabase
      .from("todos")
      .upsert(changed)
      .then(({ error }) => {
        if (!error) return;
        // 失敗したら次の変更で送り直せるよう、保存済みの記録を消しておく
        for (const row of changed) saved.current.delete(row.id);
        fail("タスクを保存できませんでした")(error);
      });
  }, [todos, loaded, activeId, fail]);

  // マウスは少し動かしてからドラッグ開始（クリックと区別）、
  // タッチは長押しでドラッグ開始（スクロールと区別）
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        text: trimmed,
        completed: false,
        createdAt: Date.now(),
        comments: [],
      },
    ]);
    setText("");
  };

  // チェックで反対側のカラムの末尾へ移動する
  const toggleTodo = (id: string, completed: boolean) => {
    setTodos((prev) => {
      const target = prev.find((t) => t.id === id);
      if (!target) return prev;
      return [...prev.filter((t) => t.id !== id), { ...target, completed }];
    });
  };

  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    saved.current.delete(id);
    // コメントはテーブルの設定（on delete cascade）で一緒に消える
    supabase
      .from("todos")
      .delete()
      .eq("id", id)
      .then(({ error }) => fail("タスクを削除できませんでした")(error));
  };

  const addComment = (todoId: string, text: string) => {
    const comment: Comment = {
      id: crypto.randomUUID(),
      authorId: currentUser.id,
      authorName: currentUser.name,
      text,
      createdAt: Date.now(),
    };
    setTodos((prev) =>
      prev.map((t) =>
        t.id === todoId ? { ...t, comments: [...t.comments, comment] } : t,
      ),
    );
    supabase
      .from("comments")
      .insert({
        id: comment.id,
        todo_id: todoId,
        author_name: comment.authorName,
        text,
      })
      .then(({ error }) => fail("コメントを保存できませんでした")(error));
  };

  // id（カラムまたはタスク）が属するカラムの完了状態を返す
  const completedOf = (id: UniqueIdentifier, list: Todo[]) => {
    if (isColumnId(id)) return COLUMNS.find((c) => c.id === id)!.completed;
    return list.find((t) => t.id === id)?.completed;
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(active.id);
  };

  // ドラッグ中に別カラムへ入ったら、その場でカラムを移す
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setTodos((prev) => {
      const from = completedOf(active.id, prev);
      const to = completedOf(over.id, prev);
      if (from === undefined || to === undefined || from === to) return prev;

      const moving = { ...prev.find((t) => t.id === active.id)!, completed: to };
      const rest = prev.filter((t) => t.id !== active.id);
      // カラム自体の上なら末尾、タスクの上ならそのタスクの位置に入れる
      const overIndex = rest.findIndex((t) => t.id === over.id);
      const insertAt = overIndex === -1 ? rest.length : overIndex;
      return [...rest.slice(0, insertAt), moving, ...rest.slice(insertAt)];
    });
  };

  // 同じカラム内での並べ替えを確定する
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id || isColumnId(over.id)) return;
    setTodos((prev) => {
      const from = prev.findIndex((t) => t.id === active.id);
      const to = prev.findIndex((t) => t.id === over.id);
      if (from === -1 || to === -1) return prev;
      if (prev[from].completed !== prev[to].completed) return prev;
      return arrayMove(prev, from, to);
    });
  };

  const activeTodo = todos.find((t) => t.id === activeId);
  const doneCount = todos.filter((t) => t.completed).length;
  const progress = todos.length
    ? Math.round((doneCount / todos.length) * 100)
    : 0;

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Todo ボード
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ドラッグ＆ドロップでタスクを移動できます
          </p>
        </div>
        {todos.length > 0 && (
          <div className="flex flex-col gap-1.5 sm:items-end">
            <span className="text-sm text-muted-foreground">
              {doneCount} / {todos.length} 件完了（{progress}%）
            </span>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted sm:w-48">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex gap-2 rounded-2xl border bg-card p-2 shadow-sm"
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="新しいタスクを入力"
          aria-label="新しいタスク"
          className="h-10 border-0 shadow-none focus-visible:ring-0"
        />
        <Button
          type="submit"
          disabled={!text.trim()}
          className="h-10 rounded-xl px-4"
        >
          <Plus />
          追加
        </Button>
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 font-medium underline-offset-4 hover:underline"
          >
            閉じる
          </button>
        </div>
      )}

      {!loaded && (
        <p className="text-center text-sm text-muted-foreground">読み込み中…</p>
      )}

      <DndContext
        id="todo-board"
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          {COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              todos={todos.filter((t) => t.completed === column.completed)}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
              onAddComment={addComment}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTodo ? <TaskCardView todo={activeTodo} overlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
