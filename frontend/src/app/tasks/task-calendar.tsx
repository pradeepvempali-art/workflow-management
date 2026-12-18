"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type CalendarTask = {
  id: string;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  startDate: string | null;
  dueDate: string | null;
  project: { name: string } | null;
  assignee: { firstName: string; lastName: string } | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHOW_PER_DAY = 3;

// Same priority colours as the task cards
const PRIORITY_BORDER: Record<CalendarTask["priority"], string> = {
  URGENT: "border-l-rose-500",
  HIGH: "border-l-orange-500",
  MEDIUM: "border-l-blue-500",
  LOW: "border-l-slate-300",
};

// Due dates are saved as plain dates ("2026-12-20"), so use the date part
function dateKey(value: string) {
  return value.slice(0, 10);
}

function keyOf(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function todayKey() {
  const now = new Date();
  return keyOf(now.getFullYear(), now.getMonth(), now.getDate());
}

// 6 weeks of days, starting on the Monday on or before the 1st
function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(Date.UTC(year, month, 1 - offset + index));
    return {
      key: date.toISOString().slice(0, 10),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month,
    };
  });
}

export default function TaskCalendar({
  tasks,
  canReschedule,
}: {
  tasks: CalendarTask[];
  canReschedule: boolean;
}) {
  const router = useRouter();
  const today = todayKey();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)) - 1);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [moved, setMoved] = useState<Record<string, string>>({}); // taskId -> new due date
  const [dragging, setDragging] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);
  const [error, setError] = useState("");

  const dueOf = (task: CalendarTask) =>
    moved[task.id] ?? (task.dueDate ? dateKey(task.dueDate) : null);

  const byDay = new Map<string, CalendarTask[]>();
  tasks.forEach((task) => {
    const due = dueOf(task);
    if (!due) return;
    byDay.set(due, [...(byDay.get(due) ?? []), task]);
  });

  const noDueDate = tasks.filter((task) => !dueOf(task));
  const days = monthGrid(year, month);
  const monthPrefix = keyOf(year, month, 1).slice(0, 7);
  const inThisMonth = tasks.filter((task) => dueOf(task)?.startsWith(monthPrefix)).length;
  const monthName = new Date(Date.UTC(year, month, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  function goToMonth(change: number) {
    const date = new Date(Date.UTC(year, month + change, 1));
    setYear(date.getUTCFullYear());
    setMonth(date.getUTCMonth());
    setExpandedDay(null);
  }

  async function reschedule(taskId: string, newDue: string) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || dueOf(task) === newDue) return;

    if (task.startDate && dateKey(task.startDate) > newDue) {
      setError(`"${task.title}" starts on ${dateKey(task.startDate)}, so it can't be due earlier.`);
      return;
    }

    const previous = moved[taskId];
    setError("");
    setMoved((current) => ({ ...current, [taskId]: newDue }));

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate: newDue }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not change the due date",
        );
      }
      router.refresh();
    } catch (moveError) {
      setMoved((current) => {
        const next = { ...current };
        if (previous) next[taskId] = previous;
        else delete next[taskId];
        return next;
      });
      setError(moveError instanceof Error ? moveError.message : "Could not change the due date");
    }
  }

  return (
    <div className="space-y-4">
      {/* MONTH NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => goToMonth(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
          >
            ‹
          </button>
          <h3 className="min-w-[150px] text-center text-lg font-extrabold text-slate-900">{monthName}</h3>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => goToMonth(1)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => {
              setYear(Number(today.slice(0, 4)));
              setMonth(Number(today.slice(5, 7)) - 1);
              setExpandedDay(null);
            }}
            className="ml-1 rounded-xl px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
          >
            Today
          </button>
        </div>
        <p className="text-xs text-slate-500">
          {inThisMonth} {inThisMonth === 1 ? "task" : "tasks"} due this month
          {canReschedule && " · Drag a task to another day to change its due date"}
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* CALENDAR GRID */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                {weekday}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day) => {
              const dayTasks = byDay.get(day.key) ?? [];
              const expanded = expandedDay === day.key;
              const visible = expanded ? dayTasks : dayTasks.slice(0, SHOW_PER_DAY);
              const isToday = day.key === today;

              return (
                <div
                  key={day.key}
                  onDragOver={(event) => {
                    if (!dragging) return;
                    event.preventDefault();
                    if (overDay !== day.key) setOverDay(day.key);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node)) setOverDay(null);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const taskId = event.dataTransfer.getData("text/plain") || dragging;
                    setDragging(null);
                    setOverDay(null);
                    if (taskId) reschedule(taskId, day.key);
                  }}
                  className={`min-h-[118px] border-b border-r border-slate-100 p-1.5 transition [&:nth-child(7n)]:border-r-0 ${
                    day.inMonth ? "bg-white" : "bg-slate-50/70"
                  } ${overDay === day.key ? "bg-blue-50 ring-2 ring-inset ring-blue-300" : ""}`}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold ${
                        isToday
                          ? "bg-blue-600 text-white"
                          : day.inMonth
                            ? "text-slate-700"
                            : "text-slate-400"
                      }`}
                    >
                      {day.day}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {visible.map((task) => {
                      const done = task.status === "DONE";
                      const overdue = !done && day.key < today;
                      return (
                        <Link
                          key={task.id}
                          href={`/tasks/${task.id}`}
                          draggable={canReschedule}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("text/plain", task.id);
                            event.dataTransfer.effectAllowed = "move";
                            setDragging(task.id);
                          }}
                          onDragEnd={() => {
                            setDragging(null);
                            setOverDay(null);
                          }}
                          title={`${task.title} · ${task.status.replaceAll("_", " ")} · ${task.priority}${
                            task.assignee ? ` · ${task.assignee.firstName} ${task.assignee.lastName}` : ""
                          }`}
                          className={`block truncate rounded-md border-l-[3px] px-1.5 py-1 text-[11px] font-semibold leading-4 transition hover:shadow-sm ${
                            PRIORITY_BORDER[task.priority]
                          } ${
                            done
                              ? "bg-emerald-50 text-emerald-800 line-through decoration-emerald-400"
                              : overdue
                                ? "bg-rose-50 text-rose-800"
                                : "bg-slate-50 text-slate-800 hover:bg-blue-50"
                          } ${dragging === task.id ? "opacity-40" : ""} ${canReschedule ? "cursor-grab active:cursor-grabbing" : ""}`}
                        >
                          {done ? "✓ " : overdue ? "⚠ " : ""}
                          {task.title}
                        </Link>
                      );
                    })}

                    {dayTasks.length > SHOW_PER_DAY && (
                      <button
                        type="button"
                        onClick={() => setExpandedDay(expanded ? null : day.key)}
                        className="w-full rounded-md px-1.5 py-0.5 text-left text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                      >
                        {expanded ? "Show less" : `+${dayTasks.length - SHOW_PER_DAY} more`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* LEGEND */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="font-semibold text-slate-500">Left edge = priority:</span>
        {(["URGENT", "HIGH", "MEDIUM", "LOW"] as const).map((priority) => (
          <span key={priority} className="flex items-center gap-1.5">
            <span className={`h-3 w-1 rounded-sm border-l-[3px] ${PRIORITY_BORDER[priority]}`} />
            {priority.charAt(0) + priority.slice(1).toLowerCase()}
          </span>
        ))}
        <span className="flex items-center gap-1.5"><span className="rounded bg-rose-50 px-1 text-rose-800">⚠</span> Overdue</span>
        <span className="flex items-center gap-1.5"><span className="rounded bg-emerald-50 px-1 text-emerald-800">✓</span> Done</span>
      </div>

      {/* TASKS WITHOUT DUE DATE */}
      {noDueDate.length > 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4">
          <p className="text-sm font-bold text-slate-800">
            No due date <span className="font-semibold text-slate-400">({noDueDate.length})</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {canReschedule ? "Drag one onto a day to give it a due date." : "These tasks don't appear on the calendar."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {noDueDate.map((task) => (
              <Link
                key={task.id}
                href={`/tasks/${task.id}`}
                draggable={canReschedule}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", task.id);
                  setDragging(task.id);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setOverDay(null);
                }}
                className={`max-w-[220px] truncate rounded-md border-l-[3px] bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-blue-50 ${
                  PRIORITY_BORDER[task.priority]
                } ${canReschedule ? "cursor-grab" : ""}`}
              >
                {task.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
