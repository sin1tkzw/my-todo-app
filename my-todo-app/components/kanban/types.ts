export type Comment = {
  id: string;
  authorId: string;
  /** 投稿時点の投稿者名 */
  authorName: string;
  text: string;
  createdAt: number;
};

export type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  comments: Comment[];
};

export type ColumnId = "todo" | "done";

export type Column = {
  id: ColumnId;
  title: string;
  completed: boolean;
};

export const COLUMNS: Column[] = [
  { id: "todo", title: "未完了", completed: false },
  { id: "done", title: "完了済み", completed: true },
];

export const isColumnId = (id: unknown): id is ColumnId =>
  COLUMNS.some((c) => c.id === id);
