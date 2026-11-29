"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { SortableTaskCard } from "./task-card";
import type { Column, Todo } from "./types";

type KanbanColumnProps = {
  column: Column;
  todos: Todo[];
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onAddComment: (todoId: string, text: string) => void;
};

export function KanbanColumn({
  column,
  todos,
  onToggle,
  onDelete,
  onAddComment,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const Icon = column.completed ? CheckCircle2 : Circle;

  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border bg-muted/40 p-3 shadow-sm transition-colors sm:p-4",
        isOver && "bg-muted/80 ring-2 ring-primary/20",
      )}
      aria-labelledby={`column-${column.id}`}
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <h2
          id={`column-${column.id}`}
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <Icon
            className={cn(
              "h-4 w-4",
              column.completed ? "text-emerald-500" : "text-sky-500",
            )}
            aria-hidden
          />
          {column.title}
        </h2>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            column.completed
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-sky-500/15 text-sky-700 dark:text-sky-300",
          )}
          aria-label={`${todos.length}件`}
        >
          {todos.length}
        </span>
      </header>

      <SortableContext
        id={column.id}
        items={todos.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul
          ref={setNodeRef}
          className="flex min-h-32 flex-1 flex-col gap-2"
        >
          {todos.map((todo) => (
            <SortableTaskCard
              key={todo.id}
              todo={todo}
              onToggle={onToggle}
              onDelete={onDelete}
              onAddComment={onAddComment}
            />
          ))}
          {todos.length === 0 && (
            <li className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
              {column.completed
                ? "完了したタスクはここに表示されます"
                : "タスクはまだありません"}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}
