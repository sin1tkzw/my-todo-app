"use client";

import { useState, type FormEvent, type SyntheticEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Comment } from "./types";

type CommentSectionProps = {
  todoId: string;
  comments: Comment[];
  onAddComment?: (todoId: string, text: string) => void;
  readOnly?: boolean;
};

// コメント欄での入力・クリック・テキスト選択でカードのドラッグが始まらないようにする
const stop = (e: SyntheticEvent) => e.stopPropagation();

export function CommentSection({
  todoId,
  comments,
  onAddComment,
  readOnly,
}: CommentSectionProps) {
  const [text, setText] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onAddComment?.(todoId, trimmed);
    setText("");
  };

  return (
    <div
      className="mt-3 flex cursor-default select-text flex-col gap-2 border-t pt-3"
      onMouseDown={stop}
      onTouchStart={stop}
      onKeyDown={stop}
    >
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        コメント
        {comments.length > 0 && <span>（{comments.length}）</span>}
      </p>

      {comments.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          コメントはありません
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-lg bg-muted/60 px-3 py-2 text-xs"
            >
              <span className="font-semibold">{comment.authorName}</span>
              <p className="mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-foreground/80">
                {comment.text}
              </p>
            </li>
          ))}
        </ul>
      )}

      {!readOnly && (
        <form onSubmit={handleSubmit} className="flex gap-1.5">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="コメントを入力"
            aria-label="コメントを入力"
            className="h-8 text-xs md:text-xs"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!text.trim()}
            className="h-8 shrink-0 px-2.5 text-xs"
          >
            <Send />
            追加
          </Button>
        </form>
      )}
    </div>
  );
}
