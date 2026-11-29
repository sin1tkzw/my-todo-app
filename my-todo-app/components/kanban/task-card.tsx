"use client";

import { forwardRef, type HTMLAttributes, type KeyboardEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { CommentSection } from "./comment-section";
import type { Todo } from "./types";

type TaskCardViewProps = Omit<HTMLAttributes<HTMLDivElement>, "onToggle"> & {
  todo: Todo;
  onToggle?: (id: string, completed: boolean) => void;
  onDelete?: (id: string) => void;
  onAddComment?: (todoId: string, text: string) => void;
  dragging?: boolean;
  overlay?: boolean;
};

// チェックボックスや削除ボタンでのキー操作がドラッグ開始と競合しないようにする
const stopKeys = (e: KeyboardEvent) => e.stopPropagation();

export const TaskCardView = forwardRef<HTMLDivElement, TaskCardViewProps>(
  (
    {
      todo,
      onToggle,
      onDelete,
      onAddComment,
      dragging,
      overlay,
      className,
      ...props
    },
    ref,
  ) => {
    const checkboxId = `todo-${todo.id}${overlay ? "-overlay" : ""}`;
    return (
      <div
        ref={ref}
        className={cn(
          "group relative rounded-xl border bg-card p-3 pl-2 shadow-sm",
          "cursor-grab touch-manipulation select-none transition-shadow hover:shadow-md active:cursor-grabbing",
          "border-l-4",
          todo.completed ? "border-l-emerald-500" : "border-l-sky-500",
          dragging && "opacity-40",
          overlay &&
            "rotate-2 cursor-grabbing shadow-xl ring-2 ring-primary/20",
          className,
        )}
        {...props}
      >
        <div className="flex items-center gap-3">
          <GripVertical
            className="h-4 w-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground"
            aria-hidden
          />
          <Checkbox
            id={checkboxId}
            checked={todo.completed}
            onCheckedChange={(checked) => onToggle?.(todo.id, checked === true)}
            onKeyDown={stopKeys}
            className="h-5 w-5 rounded-full data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500"
            aria-label={todo.completed ? "未完了に戻す" : "完了にする"}
          />
          <label
            htmlFor={checkboxId}
            className={cn(
              "min-w-0 flex-1 cursor-pointer break-words text-sm leading-relaxed",
              todo.completed && "text-muted-foreground line-through",
            )}
          >
            {todo.text}
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100"
            onClick={() => onDelete?.(todo.id)}
            onKeyDown={stopKeys}
            aria-label={`「${todo.text}」を削除`}
            title="削除"
          >
            <Trash2 />
          </Button>
        </div>
        <div className="pl-7">
          <CommentSection
            todoId={todo.id}
            comments={todo.comments}
            onAddComment={onAddComment}
            readOnly={overlay}
          />
        </div>
      </div>
    );
  },
);
TaskCardView.displayName = "TaskCardView";

type SortableTaskCardProps = {
  todo: Todo;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onAddComment: (todoId: string, text: string) => void;
};

export function SortableTaskCard({
  todo,
  onToggle,
  onDelete,
  onAddComment,
}: SortableTaskCardProps) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id });

  return (
    <li>
      <TaskCardView
        ref={setNodeRef}
        todo={todo}
        onToggle={onToggle}
        onDelete={onDelete}
        onAddComment={onAddComment}
        dragging={isDragging}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        {...attributes}
        {...listeners}
      />
    </li>
  );
}
