import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import Link from "next/link";

// ---------------- TYPES ----------------

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  _count?: { members: number; tasks: number };
};

type DashboardTask = {
  id: string;
  title: string;
  description?: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "CANCELLED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate?: string | null;
  project: { id: string; name: string };
  assignee: { id: string; firstName: string; lastName: string } | null;
};

type OverdueTask = DashboardTask & { dueDate: string };

type TeamWorkload = {
  userId: string;
  name: string;
  role: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  remainingTasks: number;
};

type DashboardSummary = {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  remainingTasks: number;
  completionPercentage: number;
  priorityOverview: { urgent: number; high: number; medium: number; low: number };
  overdueTaskCount: number;
  overdueTasks: OverdueTask[];
  recentTasks: DashboardTask[];
  teamWorkload: TeamWorkload[];
};

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
};

const defaultSummary: DashboardSummary = {
  totalTasks: 0,
  completedTasks: 0,
  inProgressTasks: 0,
  pendingTasks: 0,
  remainingTasks: 0,
  completionPercentage: 0,
  priorityOverview: { urgent: 0, high: 0, medium: 0, low: 0 },
  overdueTaskCount: 0,
  overdueTasks: [],
  recentTasks: [],
  teamWorkload: [],
};

// ---------------- DATA ----------------

async function backendFetch(path: string) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) throw new Error("No access token found");

  const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";

  return fetch(`${backendUrl}${path}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
}

async function getProjects(): Promise<Project[]> {
  try {
    const response = await backendFetch("/api/projects");
    if (!response.ok) throw new Error("Failed to fetch projects");
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Dashboard projects error:", error);
    return [];
  }
}

async function getDashboardSummary(): Promise<DashboardSummary> {
  try {
    const response = await backendFetch("/api/tasks/dashboard/summary");
    if (!response.ok) throw new Error("Failed to fetch dashboard summary");
    const data = await response.json();

    return {
      ...defaultSummary,
      ...data,
      priorityOverview: {
        ...defaultSummary.priorityOverview,
        ...(data.priorityOverview ?? {}),
      },
      overdueTaskCount: data.overdueTaskCount ?? 0,
      overdueTasks: Array.isArray(data.overdueTasks)
        ? data.overdueTasks.filter(
            (task: OverdueTask) =>
              task.dueDate && task.status !== "DONE" && task.status !== "CANCELLED"
          )
        : [],
      recentTasks: Array.isArray(data.recentTasks) ? data.recentTasks : [],
      teamWorkload: Array.isArray(data.teamWorkload) ? data.teamWorkload : [],
    };
  } catch (error) {
    console.error("Dashboard summary error:", error);
    return defaultSummary;
  }
}

async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    if (!accessToken) return null;

    const tokenPayload = accessToken.split(".")[1];
    if (!tokenPayload) return null;

    const payload = JSON.parse(Buffer.from(tokenPayload, "base64url").toString("utf8"));
    const userId = payload.sub;
    if (!userId) return null;

    const response = await backendFetch(`/api/users/${encodeURIComponent(userId)}`);
    if (!response.ok) throw new Error("Failed to fetch current user");
    return await response.json();
  } catch (error) {
    console.error("Dashboard current user error:", error);
    return null;
  }
}

async function getUsersCount(): Promise<number> {
  try {
    const response = await backendFetch("/api/users");
    if (!response.ok) throw new Error("Failed to fetch users");
    const users: User[] = await response.json();
    return Array.isArray(users) ? users.filter((user) => user.isActive).length : 0;
  } catch (error) {
    console.error("Dashboard users error:", error);
    return 0;
  }
}

// ---------------- HELPERS ----------------

function formatStatus(value: string) {
  return value.replaceAll("_", " ");
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function priorityStyle(priority: string) {
  const styles: Record<string, string> = {
    URGENT: "bg-rose-50 text-rose-700 ring-rose-200",
    HIGH: "bg-orange-50 text-orange-700 ring-orange-200",
    MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
    LOW: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  };
  return styles[priority] ?? "bg-slate-100 text-slate-600 ring-slate-200";
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    DONE: "bg-emerald-50 text-emerald-700",
    IN_PROGRESS: "bg-blue-50 text-blue-700",
    IN_REVIEW: "bg-violet-50 text-violet-700",
    CANCELLED: "bg-rose-50 text-rose-700",
    TODO: "bg-slate-100 text-slate-600",
  };
  return styles[status] ?? "bg-slate-100 text-slate-600";
}

function StatCard({
  label,
  value,
  caption,
  icon,
  tone,
}: {
  label: string;
  value: number;
  caption: string;
  icon: string;
  tone: string;
}) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className={`absolute inset-x-0 top-0 h-1 ${tone}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950">{value}</p>
          <p className="mt-1.5 text-xs text-slate-400">{caption}</p>
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-2xl text-slate-700 ring-1 ring-slate-100">
          {icon}
        </span>
      </div>
    </article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">
            {eyebrow}
          </p>
        )}
        <h2 className="text-lg font-bold tracking-tight text-slate-950">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function TeamWorkloadCard({ member }: { member: TeamWorkload }) {
  const total = member.totalTasks;
  const completedWidth = total > 0 ? (member.completedTasks / total) * 100 : 0;
  const progressWidth = total > 0 ? (member.inProgressTasks / total) * 100 : 0;
  const pendingWidth = total > 0 ? (member.pendingTasks / total) * 100 : 0;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
            {initials(member.name)}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">{member.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{formatStatus(member.role)}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          {total} tasks
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-emerald-50 p-3">
          <p className="text-[10px] font-semibold text-emerald-700">Completed</p>
          <p className="mt-1 text-xl font-bold text-emerald-800">{member.completedTasks}</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-3">
          <p className="text-[10px] font-semibold text-blue-700">In progress</p>
          <p className="mt-1 text-xl font-bold text-blue-800">{member.inProgressTasks}</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-3">
          <p className="text-[10px] font-semibold text-amber-700">Pending</p>
          <p className="mt-1 text-xl font-bold text-amber-800">{member.pendingTasks}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs text-slate-500">
          <span>Task distribution</span>
          <span className="font-semibold text-slate-700">{total} total</span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="bg-emerald-500" style={{ width: `${completedWidth}%` }} />
          <div className="bg-blue-500" style={{ width: `${progressWidth}%` }} />
          <div className="bg-amber-400" style={{ width: `${pendingWidth}%` }} />
        </div>
        {total === 0 && <p className="mt-2 text-xs text-slate-400">No tasks assigned to this member.</p>}
      </div>
    </article>
  );
}

// ---------------- DASHBOARD ----------------

async function DashboardContent() {
  await connection();

  const currentUser = await getCurrentUser();
  const [projects, summary, teamMembers] = await Promise.all([
    getProjects(),
    getDashboardSummary(),
    currentUser?.role === "EMPLOYEE" ? Promise.resolve(0) : getUsersCount(),
  ]);

  const activeProjects = projects.filter((project) => project.status === "ACTIVE");

  const stats = [
    {
      label: "Total Projects",
      value: projects.length,
      caption: "Projects available to you",
      icon: "▦",
      tone: "bg-blue-500",
    },
    {
      label: "Total Tasks",
      value: summary.totalTasks,
      caption: "Tasks in your workspace",
      icon: "☑",
      tone: "bg-violet-500",
    },
    {
      label: "Completed Tasks",
      value: summary.completedTasks,
      caption: `${summary.completionPercentage}% completion`,
      icon: "✓",
      tone: "bg-emerald-500",
    },
    ...(currentUser?.role === "EMPLOYEE"
      ? []
      : [
          {
            label: "Team Members",
            value: teamMembers,
            caption: "Active workspace users",
            icon: "♙",
            tone: "bg-amber-500",
          },
        ]),
  ];

  const priorities = [
    { label: "Urgent", count: summary.priorityOverview.urgent, bar: "bg-rose-500", color: "text-rose-700", bg: "bg-rose-50" },
    { label: "High", count: summary.priorityOverview.high, bar: "bg-orange-500", color: "text-orange-700", bg: "bg-orange-50" },
    { label: "Medium", count: summary.priorityOverview.medium, bar: "bg-amber-500", color: "text-amber-700", bg: "bg-amber-50" },
    { label: "Low", count: summary.priorityOverview.low, bar: "bg-emerald-500", color: "text-emerald-700", bg: "bg-emerald-50" },
  ];

  return (
    <div className="min-h-full bg-[#f3f6fb] text-slate-900">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-gradient-to-r from-[#14265a] via-[#1d438f] to-[#2563eb] px-6 py-9 text-white shadow-lg sm:px-9 lg:px-10">
        <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border-[45px] border-white/5" />
        <div className="pointer-events-none absolute right-[25%] top-12 h-56 w-56 rounded-full bg-white/5 blur-2xl" />
        <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-blue-100">Workspace / Overview</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Dashboard</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
              Welcome back{currentUser ? `, ${currentUser.firstName}` : ""}. Monitor projects, tasks and team activity from one place.
            </p>
          </div>

        </div>
      </section>

      <div className="mx-auto w-full max-w-[1600px] space-y-8 p-5 sm:p-7 lg:p-9">
        {/* KPI */}
        <section>
          <SectionHeading
            eyebrow="At a glance"
            title="Workspace performance"
            description="A quick snapshot of your current workspace."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {stats.map((item) => <StatCard key={item.label} {...item} />)}
          </div>
        </section>

        {/* PROJECTS + COMPLETION */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
            <SectionHeading
              eyebrow="Delivery"
              title="Active projects"
              description="Projects currently in progress."
              action={
                <Link href="/projects" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100">
                  View all projects →
                </Link>
              }
            />
            <div className="space-y-3">
              {activeProjects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
                  No active projects available.
                </div>
              ) : (
                activeProjects.map((project, index) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="group flex items-start gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/40"
                  >
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white ${index % 3 === 0 ? "bg-gradient-to-br from-blue-500 to-indigo-600" : index % 3 === 1 ? "bg-gradient-to-br from-violet-500 to-purple-600" : "bg-gradient-to-br from-emerald-500 to-teal-600"}`}>
                      {project.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-900 transition group-hover:text-blue-700">{project.name}</h3>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">{formatStatus(project.status)}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{project.description || "No description provided."}</p>
                      <div className="mt-3 flex flex-wrap gap-5 text-xs text-slate-500">
                        <span><strong className="text-slate-800">{project._count?.tasks ?? 0}</strong> Tasks</span>
                        <span><strong className="text-slate-800">{project._count?.members ?? 0}</strong> Members</span>
                      </div>
                    </div>
                    <span className="pt-2 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600">→</span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading title="Task completion" description="Overall progress across visible tasks." />
            <div className="my-7 flex justify-center">
              <div
                className="flex h-44 w-44 items-center justify-center rounded-full shadow-inner"
                style={{ background: `conic-gradient(#2563eb 0% ${Math.min(100, Math.max(0, summary.completionPercentage))}%, #e2e8f0 ${Math.min(100, Math.max(0, summary.completionPercentage))}% 100%)` }}
              >
                <div className="flex h-[138px] w-[138px] flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-4xl font-extrabold tracking-tight text-slate-950">{summary.completionPercentage}%</span>
                  <span className="mt-1 text-xs text-slate-500">Completed</span>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              {[
                { label: "Completed", value: summary.completedTasks, color: "bg-emerald-500" },
                { label: "In progress", value: summary.inProgressTasks, color: "bg-blue-500" },
                { label: "Pending", value: summary.pendingTasks, color: "bg-amber-400" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-600"><span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />{item.label}</div>
                  <span className="text-sm font-bold text-slate-800">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRIORITIES */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading title="Task priority overview" description="See how work is distributed by priority." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {priorities.map((item) => {
              const percentage = summary.totalTasks > 0 ? (item.count / summary.totalTasks) * 100 : 0;
              return (
                <div key={item.label} className="rounded-xl border border-slate-100 p-4 transition hover:border-slate-200 hover:shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">{item.label}</span>
                    <span className={`rounded-lg px-3 py-1.5 text-xl font-bold ${item.color} ${item.bg}`}>{item.count}</span>
                  </div>
                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${percentage}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">{percentage.toFixed(0)}% of visible tasks</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* TEAM WORKLOAD */}
        <section>
          <SectionHeading title="Team workload" description="Task distribution and progress across team members." />
          {summary.teamWorkload.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">No team workload data available.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {summary.teamWorkload.map((member) => <TeamWorkloadCard key={member.userId} member={member} />)}
            </div>
          )}
        </section>

        {/* OVERDUE TASKS */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-slate-950">Overdue tasks</h2>
              <p className="mt-1 text-sm text-slate-500">Tasks that have passed their due dates.</p>
            </div>
            <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">{summary.overdueTaskCount} overdue</span>
          </div>
          {summary.overdueTasks.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl font-bold text-emerald-600">✓</div>
              <p className="mt-3 text-sm font-semibold text-emerald-700">No overdue tasks</p>
              <p className="mt-1 text-xs text-slate-500">All tasks are within their deadlines.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.overdueTasks.map((task) => (
                <div key={task.id} className="flex flex-col justify-between gap-3 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">{task.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{task.project?.name ?? "No project"}</p>
                    <p className="mt-1 text-xs text-slate-500">Assigned to: {task.assignee ? `${task.assignee.firstName} ${task.assignee.lastName}` : "Unassigned"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ring-1 ${priorityStyle(task.priority)}`}>{task.priority}</span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Due date</p>
                      <p className="text-xs font-bold text-rose-600">{formatDate(task.dueDate)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RECENT TASKS */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-slate-950">Recent tasks</h2>
              <p className="mt-1 text-sm text-slate-500">Latest tasks across your projects.</p>
            </div>
            <Link href="/tasks" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100">View all tasks →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Task</th>
                  <th className="px-5 py-4">Project</th>
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentTasks.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500">No tasks available.</td></tr>
                ) : (
                  summary.recentTasks.map((task) => (
                    <tr key={task.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                      <td className="px-5 py-4"><p className="font-semibold text-slate-800">{task.title}</p></td>
                      <td className="px-5 py-4 text-xs text-slate-500">{task.project?.name ?? "No project"}</td>
                      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${priorityStyle(task.priority)}`}>{task.priority}</span></td>
                      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle(task.status)}`}>{formatStatus(task.status)}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-[#f3f6fb]">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="mt-3 text-sm text-slate-500">Loading dashboard...</p>
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
