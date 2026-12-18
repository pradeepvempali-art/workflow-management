"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Level = "LIGHT" | "BALANCED" | "HEAVY";

type WorkloadTask = {
  id: string;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  overdue: boolean;
  project: string | null;
  link: string;
  isSubtask: boolean;
};

type Person = {
  id: string;
  name: string;
  role: string;
  open: number;
  todo: number;
  inProgress: number;
  inReview: number;
  overdue: number;
  dueThisWeek: number;
  urgent: number;
  noDueDate: number;
  level: Level;
  tasks: WorkloadTask[];
  moreTasks: number;
};

type Workload = {
  teams: { id: string; name: string }[];
  teamId: string | null;
  today: string;
  thresholds: { heavyAt: number; lightUpTo: number; heavyOverdueAt: number };
  totals: {
    people: number;
    open: number;
    overdue: number;
    heavy: number;
    light: number;
    unassigned: number;
  };
  people: Person[];
};

// Same status colours as the Kanban board
const STATUS_PARTS = [
  { key: "todo", status: "TODO", label: "To Do", color: "bg-slate-400" },
  { key: "inProgress", status: "IN_PROGRESS", label: "In Progress", color: "bg-blue-500" },
  { key: "inReview", status: "IN_REVIEW", label: "In Review", color: "bg-amber-500" },
] as const;

const LEVELS: Record<Level, { label: string; icon: string; style: string }> = {
  HEAVY: { label: "Heavy", icon: "⚠", style: "bg-rose-50 text-rose-700 ring-rose-200" },
  BALANCED: { label: "Balanced", icon: "●", style: "bg-slate-100 text-slate-700 ring-slate-200" },
  LIGHT: { label: "Light", icon: "✓", style: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDue(key: string | null) {
  if (!key) return "No due date";
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function Tile({ label, value, detail, alert }: { label: string; value: number; detail: string; alert?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-3 flex items-center gap-2 text-3xl font-extrabold tabular-nums text-slate-900">
        {alert && <span aria-hidden className="text-lg text-rose-600">⚠</span>}
        {value}
      </p>
      <p className={`mt-1.5 text-xs ${alert ? "font-semibold text-rose-700" : "text-slate-500"}`}>{detail}</p>
    </div>
  );
}

function PersonRow({ person, maxOpen }: { person: Person; maxOpen: number }) {
  const [open, setOpen] = useState(false);
  const level = LEVELS[person.level];
  const barWidth = maxOpen > 0 ? (person.open / maxOpen) * 100 : 0;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
        {/* Who */}
        <div className="flex min-w-0 items-center gap-3 lg:w-56">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
            {initials(person.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{person.name}</p>
            <p className="mt-0.5 text-xs capitalize text-slate-500">{person.role.toLowerCase()}</p>
          </div>
        </div>

        {/* How much */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <div
              className="flex h-3 gap-[2px]"
              style={{ width: `${Math.max(barWidth, person.open > 0 ? 4 : 0)}%` }}
              role="img"
              aria-label={`${person.open} open: ${person.todo} to do, ${person.inProgress} in progress, ${person.inReview} in review`}
            >
              {STATUS_PARTS.map((part) =>
                person[part.key] > 0 ? (
                  <div
                    key={part.key}
                    title={`${part.label}: ${person[part.key]}`}
                    className={`h-full first:rounded-l last:rounded-r ${part.color}`}
                    style={{ flexGrow: person[part.key] }}
                  />
                ) : null,
              )}
            </div>
            <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
              {person.open} open
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
            {person.overdue > 0 && (
              <span className="rounded-md bg-rose-50 px-2 py-0.5 font-bold text-rose-700">⚠ {person.overdue} overdue</span>
            )}
            {person.dueThisWeek > 0 && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                {person.dueThisWeek} due this week
              </span>
            )}
            {person.urgent > 0 && (
              <span className="rounded-md bg-orange-50 px-2 py-0.5 font-semibold text-orange-800">
                {person.urgent} urgent / high
              </span>
            )}
            {person.noDueDate > 0 && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">{person.noDueDate} without due date</span>
            )}
            {person.open === 0 && <span className="text-slate-400">No open tasks — free to take new work</span>}
          </div>
        </div>

        {/* Level and actions */}
        <div className="flex items-center gap-3 lg:justify-end">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${level.style}`}>
            <span aria-hidden>{level.icon}</span>
            {level.label}
          </span>
          {person.open > 0 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              {open ? "Hide tasks" : "Show tasks"}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-100 px-5 pb-4 pt-2">
          <ul className="divide-y divide-slate-100">
            {person.tasks.map((task) => (
              <li key={task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                <Link href={`/tasks/${task.link}`} className="min-w-0 flex-1 truncate font-semibold text-slate-800 hover:text-blue-700">
                  {task.isSubtask && <span className="mr-1.5 text-xs font-normal text-slate-400">Subtask ·</span>}
                  {task.title}
                </Link>
                <span className="text-xs text-slate-500">{task.project ?? "No project"}</span>
                <span className="text-xs text-slate-500">{STATUS_PARTS.find((part) => part.status === task.status)?.label}</span>
                <span className={`w-28 text-right text-xs ${task.overdue ? "font-bold text-rose-700" : "text-slate-500"}`}>
                  {task.overdue ? "⚠ " : ""}
                  {formatDue(task.dueDate)}
                </span>
              </li>
            ))}
          </ul>
          <Link
            href={`/tasks?assigneeId=${person.id}&view=board`}
            className="mt-2 inline-block text-xs font-bold text-blue-600 hover:underline"
          >
            {person.moreTasks > 0 ? `See all ${person.open} on the board →` : "Open on the board →"}
          </Link>
        </div>
      )}
    </li>
  );
}

export default function WorkloadPage() {
  const [teamId, setTeamId] = useState("");
  const [data, setData] = useState<Workload | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reports/workload${teamId ? `?teamId=${encodeURIComponent(teamId)}` : ""}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Could not load workload");
        if (!cancelled) {
          setData(result);
          setLoadedFor(teamId);
          setError("");
        }
      })
      .catch((loadError: Error) => {
        if (!cancelled) {
          setError(loadError.message);
          setLoadedFor(teamId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [teamId]);

  const loading = loadedFor !== teamId;
  const maxOpen = Math.max(1, ...(data?.people ?? []).map((person) => person.open));

  return (
    <main className="min-h-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Workload</p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">Who has how much work</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Open tasks and subtasks per person, busiest first.
            </p>
          </div>

          {data && data.teams.length > 0 && (
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              Team
              <select
                value={teamId}
                onChange={(event) => setTeamId(event.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Everyone</option>
                {data.teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* KEY NUMBERS */}
            <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-5 ${loading ? "animate-pulse opacity-60" : ""}`}>
              <Tile label="Open tasks" value={data.totals.open} detail={`Across ${data.totals.people} people`} />
              <Tile
                label="Overdue"
                value={data.totals.overdue}
                detail={data.totals.overdue > 0 ? "Past their due date" : "Nothing is late"}
                alert={data.totals.overdue > 0}
              />
              <Tile
                label="Heavy load"
                value={data.totals.heavy}
                detail={`People with ${data.thresholds.heavyAt}+ open or ${data.thresholds.heavyOverdueAt}+ overdue`}
              />
              <Tile
                label="Light load"
                value={data.totals.light}
                detail={`People with ${data.thresholds.lightUpTo} or fewer open`}
              />
              <Tile label="Unassigned" value={data.totals.unassigned} detail="Open tasks with no owner" />
            </div>

            {data.totals.unassigned > 0 && (
              <p className="text-sm text-slate-600">
                {data.totals.unassigned} open {data.totals.unassigned === 1 ? "task has" : "tasks have"} no owner.{" "}
                <Link href="/tasks?assigneeId=unassigned&view=board" className="font-bold text-blue-600 hover:underline">
                  Assign them →
                </Link>
              </p>
            )}

            {/* PEOPLE */}
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">People</h2>
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                  {STATUS_PARTS.map((part) => (
                    <span key={part.key} className="flex items-center gap-1.5">
                      <span className={`h-2.5 w-2.5 rounded-sm ${part.color}`} />
                      {part.label}
                    </span>
                  ))}
                </div>
              </div>

              {data.people.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
                  No active people in this team.
                </p>
              ) : (
                <ul className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
                  {data.people.map((person) => (
                    <PersonRow key={person.id} person={person} maxOpen={maxOpen} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {!data && !error && <div className="h-64 animate-pulse rounded-3xl bg-white" />}
      </div>
    </main>
  );
}
