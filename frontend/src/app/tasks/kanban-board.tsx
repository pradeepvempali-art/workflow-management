"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

export type BoardTask = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  assigneeId: string | null;
  dueDate: string | null;
  project: { id: string; name: string } | null;
  assignee: { firstName: string; lastName: string } | null;
  _count?: { subtasks: number; comments: number };
};

const COLUMNS: { status: TaskStatus; label: string; dot: string; drop: string }[] = [
  { status: "TODO", label: "To Do", dot: "bg-slate-400", drop: "ring-slate-300 bg-slate-100/80" },
  { status: "IN_PROGRESS", label: "In Progress", dot: "bg-blue-500", drop: "ring-blue-300 bg-blue-50" },
  { status: "IN_REVIEW", label: "In Review", dot: "bg-amber-500", drop: "ring-amber-300 bg-amber-50" },
  { status: "DONE", label: "Completed", dot: "bg-emerald-500", drop: "ring-emerald-300 bg-emerald-50" },
];

const PRIORITY_BAR: Record<BoardTask["priority"], string> = {
  URGENT: "bg-rose-500",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-blue-500",
  LOW: "bg-slate-300",
};

const PRIORITY_BADGE: Record<BoardTask["priority"], string> = {
  URGENT: "bg-rose-50 text-rose-700",
  HIGH: "bg-orange-50 text-orange-700",
  MEDIUM: "bg-blue-50 text-blue-700",
  LOW: "bg-slate-100 text-slate-600",
};

function isOverdue(task: BoardTask) {
  return (
    !!task.dueDate &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0)
  );
}

function shortDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export default function KanbanBoard({
  tasks,
  currentUserId,
  isManager,
}: {
  tasks: BoardTask[];
  currentUserId: string;
  isManager: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState(tasks);
  const [serverTasks, setServerTasks] = useState(tasks);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Take fresh data from the server after filters change or a refresh
  if (tasks !== serverTasks) {
    setServerTasks(tasks);
    setItems(tasks);
  }

  const canMove = (task: BoardTask) =>
    isManager || task.assigneeId === currentUserId;

  async function moveTask(taskId: string, status: TaskStatus) {
    const task = items.find((item) => item.id === taskId);
    if (!task || task.status === status || !canMove(task)) return;

    const previous = items;
    setError("");
    setSavingId(taskId);
    // Move the card straight away; put it back if the save fails
    setItems((current) =>
      current.map((item) => (item.id === taskId ? { ...item, status } : item)),
    );

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Could not move the task",
        );
      }

      router.refresh();
    } catch (moveError) {
      setItems(previous);
      setError(
        moveError instanceof Error ? moveError.message : "Could not move the task",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-xs font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const columnTasks = items.filter((task) => task.status === column.status);
          const isDropTarget = overColumn === column.status && draggingId !== null;

          return (
            <section
              key={column.status}
              aria-label={`${column.label} column`}
              onDragOver={(event) => {
                if (!draggingId) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (overColumn !== column.status) setOverColumn(column.status);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setOverColumn(null);
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                const taskId = event.dataTransfer.getData("text/plain") || draggingId;
                setOverColumn(null);
                setDraggingId(null);
                if (taskId) moveTask(taskId, column.status);
              }}
              className={`flex min-h-[320px] flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-3 transition ${
                isDropTarget ? `ring-2 ${column.drop}` : ""
              }`}
            >
              <header className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                  <h3 className="text-sm font-extrabold text-slate-800">{column.label}</h3>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-500 ring-1 ring-slate-200">
                  {columnTasks.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-3">
                {columnTasks.length === 0 && (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center text-xs text-slate-400">
                    {draggingId ? "Drop here" : "No tasks"}
                  </div>
                )}

                {columnTasks.map((task) => {
                  const movable = canMove(task);
                  const overdue = isOverdue(task);

                  return (
                    <article
                      key={task.id}
                      draggable={movable && savingId !== task.id}
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", task.id);
                        event.dataTransfer.effectAllowed = "move";
                        setDraggingId(task.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOverColumn(null);
                      }}
                      className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition ${
                        movable ? "cursor-grab active:cursor-grabbing hover:shadow-md" : ""
                      } ${draggingId === task.id ? "opacity-40" : ""} ${
                        savingId === task.id ? "animate-pulse" : ""
                      }`}
                    >
                      <div className={`h-1 ${PRIORITY_BAR[task.priority]}`} />
                      <div className="p-3">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/tasks/${task.id}`}
                            className="line-clamp-2 text-sm font-bold leading-5 text-slate-900 hover:text-blue-700"
                          >
                            {task.title}
                          </Link>
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold ${PRIORITY_BADGE[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                        </div>

                        <p className="mt-1.5 truncate text-[11px] text-slate-500">
                          {task.project?.name ?? "No project"}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[10px] font-bold text-blue-700">
                              {task.assignee
                                ? `${task.assignee.firstName[0] ?? ""}${task.assignee.lastName[0] ?? ""}`.toUpperCase()
                                : "—"}
                            </span>
                            <span className="truncate text-[11px] font-semibold text-slate-600">
                              {task.assignee
                                ? `${task.assignee.firstName} ${task.assignee.lastName}`
                                : "Unassigned"}
                            </span>
                          </div>

                          {task.dueDate && (
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                overdue ? "bg-rose-50 text-rose-700" : "text-slate-400"
                              }`}
                            >
                              {overdue ? "Overdue · " : ""}
                              {shortDate(task.dueDate)}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                          <div className="flex gap-3 text-[11px] text-slate-400">
                            <span title="Subtasks">☷ {task._count?.subtasks ?? 0}</span>
                            <span title="Comments">▤ {task._count?.comments ?? 0}</span>
                          </div>

                          {/* Works with keyboard and on phones, where dragging is not available */}
                          {movable && (
                            <select
                              aria-label={`Move "${task.title}" to`}
                              value={task.status}
                              disabled={savingId === task.id}
                              onChange={(event) =>
                                moveTask(task.id, event.target.value as TaskStatus)
                              }
                              className="h-7 rounded-lg border border-slate-200 bg-white px-1.5 text-[10px] font-semibold text-slate-600 outline-none focus:border-blue-400"
                            >
                              {COLUMNS.map((option) => (
                                <option key={option.status} value={option.status}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-center text-xs text-slate-400">
        Drag a card to another column, or use its menu, to change the status.
      </p>
    </div>
  );
}
