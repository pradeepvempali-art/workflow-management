"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

export type TaskFilterValues = {
  search: string;
  status: string;
  priority: string;
  projectId: string;
  assigneeId: string;
  due: string;
  view: "grid" | "board" | "calendar";
};

type Option = { id: string; name: string };

const STATUS_OPTIONS = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "DONE", label: "Completed" },
];

const PRIORITY_OPTIONS = [
  { value: "URGENT", label: "Urgent" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

const DUE_OPTIONS = [
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "week", label: "Due in 7 days" },
  { value: "none", label: "No due date" },
];

const selectClass =
  "h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

export default function TaskFilters({
  values,
  projects,
  assignees,
  showAssigneeFilter,
}: {
  values: TaskFilterValues;
  projects: Option[];
  assignees: Option[];
  showAssigneeFilter: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(values.search);

  // Always read the newest filters, even from inside the search timer
  const valuesRef = useRef(values);
  const skipSearchEffect = useRef(false);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  function apply(changes: Partial<TaskFilterValues>) {
    const next = { ...valuesRef.current, search, ...changes };
    const params = new URLSearchParams();

    (Object.keys(next) as (keyof TaskFilterValues)[]).forEach((key) => {
      const value = next[key];
      if (!value) return;
      if (key === "view" && value === "grid") return; // grid is the default
      params.set(key, value);
    });

    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  // Search waits until typing pauses, so each keystroke is not a request
  useEffect(() => {
    if (skipSearchEffect.current) {
      skipSearchEffect.current = false;
      return;
    }
    if (search === valuesRef.current.search) return;
    const timer = setTimeout(() => apply({ search }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const activeCount = [
    values.search,
    values.status,
    values.priority,
    values.projectId,
    values.assigneeId,
    values.due,
  ].filter(Boolean).length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            ⌕
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks by title or description…"
            aria-label="Search tasks"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            className={selectClass}
            value={values.status}
            onChange={(event) => apply({ status: event.target.value })}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            className={selectClass}
            value={values.priority}
            onChange={(event) => apply({ priority: event.target.value })}
          >
            <option value="">All priorities</option>
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by project"
            className={`${selectClass} max-w-[180px]`}
            value={values.projectId}
            onChange={(event) => apply({ projectId: event.target.value })}
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          {showAssigneeFilter && (
            <select
              aria-label="Filter by assignee"
              className={`${selectClass} max-w-[180px]`}
              value={values.assigneeId}
              onChange={(event) => apply({ assigneeId: event.target.value })}
            >
              <option value="">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {assignees.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter by due date"
            className={selectClass}
            value={values.due}
            onChange={(event) => apply({ due: event.target.value })}
          >
            <option value="">Any due date</option>
            {DUE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => {
                skipSearchEffect.current = search !== "";
                setSearch("");
                apply({
                  search: "",
                  status: "",
                  priority: "",
                  projectId: "",
                  assigneeId: "",
                  due: "",
                });
              }}
              className="h-10 rounded-xl px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
            >
              Clear ({activeCount})
            </button>
          )}

          <div
            role="group"
            aria-label="Choose view"
            className="flex h-10 rounded-xl bg-slate-100 p-1"
          >
            {(["grid", "board", "calendar"] as const).map((view) => (
              <button
                key={view}
                type="button"
                aria-pressed={values.view === view}
                onClick={() => apply({ view })}
                className={`rounded-lg px-3 text-xs font-bold transition ${
                  values.view === view
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {view === "grid" ? "▦ Grid" : view === "board" ? "☰ Board" : "▣ Calendar"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isPending && (
        <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-blue-100">
          <div className="h-full w-1/3 animate-pulse bg-blue-500" />
        </div>
      )}
    </section>
  );
}
