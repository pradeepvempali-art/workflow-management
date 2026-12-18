"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TrendChart, { type TrendBucket } from "./trend-chart";

type Range = 7 | 30 | 90;

type Report = {
  range: Range;
  from: string;
  to: string;
  groupedBy: "day" | "week";
  summary: {
    created: number;
    completed: number;
    createdAndDone: number | null;
    averageDaysToComplete: number | null;
    onTimeRate: number | null;
    onTimeCount: number;
    onTimeOutOf: number;
    overdueNow: number;
    openNow: number;
  };
  trend: TrendBucket[];
  projects: {
    id: string;
    name: string;
    total: number;
    done: number;
    open: number;
    overdue: number;
    completedInRange: number;
    progress: number;
  }[];
  people: {
    id: string;
    name: string;
    completed: number;
    open: number;
    overdue: number;
    onTimeRate: number | null;
  }[];
};

const RANGES: { value: Range; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

function formatDay(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function StatTile({
  label,
  value,
  detail,
  alert,
}: {
  label: string;
  value: string;
  detail: string;
  alert?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-3 flex items-center gap-2 text-3xl font-extrabold tabular-nums text-slate-900">
        {alert && (
          <span aria-hidden className="text-lg text-rose-600">
            ⚠
          </span>
        )}
        {value}
      </p>
      <p className={`mt-1.5 text-xs ${alert ? "font-semibold text-rose-700" : "text-slate-500"}`}>
        {detail}
      </p>
    </div>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function ReportsPage() {
  const [range, setRange] = useState<Range>(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<{ range: Range; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reports?range=${range}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Could not load reports");
        if (!cancelled) {
          setReport(data);
          setError(null);
        }
      })
      .catch((loadError: Error) => {
        if (!cancelled) setError({ range, message: loadError.message });
      });

    return () => {
      cancelled = true;
    };
  }, [range]);

  const loading = (!report || report.range !== range) && error?.range !== range;
  const summary = report?.summary;
  const maxCompleted = Math.max(1, ...(report?.people ?? []).map((person) => person.completed));

  return (
    <main className="min-h-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Reports</p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              How work is moving
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {report
                ? `${formatDay(report.from)} – ${formatDay(report.to)}`
                : "Trends for your tasks over time"}
            </p>
          </div>

          <div role="group" aria-label="Time range" className="flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
            {RANGES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={range === option.value}
                onClick={() => setRange(option.value)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                  range === option.value
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error?.range === range && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error.message}
          </div>
        )}

        {/* KEY NUMBERS */}
        <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-5 ${loading ? "animate-pulse opacity-60" : ""}`}>
          <StatTile
            label="Completed"
            value={summary ? String(summary.completed) : "–"}
            detail={summary ? `${summary.created} new tasks created` : "Loading…"}
          />
          <StatTile
            label="New tasks done"
            value={summary?.createdAndDone != null ? `${summary.createdAndDone}%` : "–"}
            detail="Of tasks created in this period"
          />
          <StatTile
            label="Avg. time to finish"
            value={
              summary?.averageDaysToComplete != null
                ? `${summary.averageDaysToComplete} ${summary.averageDaysToComplete === 1 ? "day" : "days"}`
                : "–"
            }
            detail="From created to done"
          />
          <StatTile
            label="Finished on time"
            value={summary?.onTimeRate != null ? `${summary.onTimeRate}%` : "–"}
            detail={
              summary && summary.onTimeOutOf > 0
                ? `${summary.onTimeCount} of ${summary.onTimeOutOf} tasks with a due date`
                : "No completed tasks had a due date"
            }
          />
          <StatTile
            label="Overdue now"
            value={summary ? String(summary.overdueNow) : "–"}
            detail={summary ? `Out of ${summary.openNow} open tasks` : "Loading…"}
            alert={Boolean(summary && summary.overdueNow > 0)}
          />
        </div>

        {/* TREND */}
        <Card
          title="Created vs completed"
          description={`New tasks and finished tasks per ${report?.groupedBy ?? "day"}. Hover a column to see the numbers.`}
        >
          {report ? (
            <div className={loading ? "opacity-50" : ""}>
              <TrendChart data={report.trend} groupedBy={report.groupedBy} />
            </div>
          ) : (
            <div className="h-[290px] animate-pulse rounded-xl bg-slate-100" />
          )}
        </Card>

        <div className="grid gap-7 xl:grid-cols-2">
          {/* PROJECTS */}
          <Card title="Projects" description="Progress of all tasks, with overdue work first.">
            {!report || report.projects.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                {report ? "No projects with tasks yet." : "Loading…"}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="pb-3 font-semibold">Project</th>
                      <th className="pb-3 font-semibold">Progress</th>
                      <th className="pb-3 text-right font-semibold">Open</th>
                      <th className="pb-3 text-right font-semibold">Overdue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.projects.map((project) => (
                      <tr key={project.id}>
                        <td className="max-w-[180px] truncate py-3 pr-3 font-semibold text-slate-800" title={project.name}>
                          {project.name}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#257de0]"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold tabular-nums text-slate-600">
                              {project.progress}%
                            </span>
                            <span className="hidden text-xs text-slate-400 sm:inline">
                              {project.done}/{project.total}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-right tabular-nums text-slate-700">{project.open}</td>
                        <td className="py-3 text-right tabular-nums">
                          {project.overdue > 0 ? (
                            <span className="font-bold text-rose-700">⚠ {project.overdue}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* PEOPLE */}
          <Card title="People" description="Tasks each person finished in this period.">
            {!report || report.people.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                {report ? "No assigned tasks yet." : "Loading…"}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="pb-3 font-semibold">Person</th>
                      <th className="pb-3 font-semibold">Completed</th>
                      <th className="pb-3 text-right font-semibold">Open</th>
                      <th className="pb-3 text-right font-semibold">Overdue</th>
                      <th className="pb-3 text-right font-semibold">On time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.people.map((person) => (
                      <tr key={person.id}>
                        <td className="max-w-[150px] truncate py-3 pr-3 font-semibold text-slate-800">
                          {person.name}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20">
                              <div
                                className="h-full rounded-r bg-[#257de0]"
                                style={{ width: `${(person.completed / maxCompleted) * 100}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold tabular-nums text-slate-900">
                              {person.completed}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-right tabular-nums text-slate-700">{person.open}</td>
                        <td className="py-3 text-right tabular-nums">
                          {person.overdue > 0 ? (
                            <span className="font-bold text-rose-700">⚠ {person.overdue}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-3 text-right tabular-nums text-slate-700">
                          {person.onTimeRate != null ? `${person.onTimeRate}%` : "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <p className="text-center text-xs text-slate-400">
          Subtasks are not counted. Want the full list?{" "}
          <Link href="/tasks?due=overdue" className="font-semibold text-blue-600 hover:underline">
            See overdue tasks
          </Link>
        </p>
      </div>
    </main>
  );
}
