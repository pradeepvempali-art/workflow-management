
import { Suspense } from "react";
import { cookies } from "next/headers";
import Navbar from "./components/navbar";
import { connection } from "next/server";

// ---------------- TYPES ----------------

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  _count?: {
    members: number;
    tasks: number;
  };
};

type DashboardTask = {
  id: string;
  title: string;
  description?: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "CANCELLED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate?: string | null;
  project: {
    id: string;
    name: string;
  };
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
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
  priorityOverview: {
    urgent: number;
    high: number;
    medium: number;
    low: number;
  };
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
  priorityOverview: {
    urgent: 0,
    high: 0,
    medium: 0,
    low: 0,
  },
  overdueTaskCount: 0,
  overdueTasks: [],
  recentTasks: [],
  teamWorkload: [],
};

// ---------------- API ----------------

async function backendFetch(path: string) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    throw new Error("No access token found");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  return fetch(`${backendUrl}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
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
    const response = await backendFetch(
      "/api/tasks/dashboard/summary"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch dashboard summary");
    }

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
              task.dueDate &&
              task.status !== "DONE" &&
              task.status !== "CANCELLED"
          )
        : [],
      recentTasks: Array.isArray(data.recentTasks)
        ? data.recentTasks
        : [],
      teamWorkload: Array.isArray(data.teamWorkload)
        ? data.teamWorkload
        : [],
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

    const payload = JSON.parse(
      Buffer.from(tokenPayload, "base64url").toString("utf8")
    );

    const userId = payload.sub;
    if (!userId) return null;

    const response = await backendFetch(
      `/api/users/${encodeURIComponent(userId)}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch current user");
    }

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

    return Array.isArray(users)
      ? users.filter((user) => user.isActive).length
      : 0;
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

// ---------------- SIDEBAR ----------------

function Sidebar({ user }: { user: User | null }) {
  const navigation = [
    { name: "Overview", icon: "▦", href: "/" },
    { name: "Projects", icon: "▤", href: "/projects" },
    { name: "My Tasks", icon: "☑", href: "/tasks" },
    { name: "Teams", icon: "♙", href: "/teams" },
    { name: "Employees", icon: "♧", href: "/users" },
  ];

  return (
    <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col bg-[#111827] px-5 py-7 text-white md:flex">
      {/* BRAND */}
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xl font-extrabold shadow-lg shadow-blue-950/40">
          W
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight">
            WorkFlow
          </h1>
          <p className="text-[11px] text-slate-400">
            Management Platform
          </p>
        </div>
      </div>

      {/* NAVIGATION */}
      <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        Workspace
      </p>

      <nav className="space-y-2">
        {navigation.map((item, index) => (
          <a
            key={item.name}
            href={item.href}
            className={`group flex items-center gap-3 rounded-xl px-4 py-3.5 text-[13px] font-medium transition-all duration-200 ${
              index === 0
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <span className="w-5 text-center text-base">
              {item.icon}
            </span>

            {item.name}

            {index === 0 && (
              <span className="ml-auto h-2 w-2 rounded-full bg-white" />
            )}
          </a>
        ))}
      </nav>

      {/* HELP SECTION */}
      <div className="mt-auto">
        <div className="mb-7 rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700 text-lg">
            ?
          </div>

          <p className="text-sm font-semibold text-white">
            Need help?
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            Contact your workspace administrator for support.
          </p>
        </div>

        {/* USER PROFILE */}
        <div className="flex items-center gap-3 border-t border-slate-700 pt-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
            {initials(
              user ? `${user.firstName} ${user.lastName}` : "User"
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {user
                ? `${user.firstName} ${user.lastName}`.trim()
                : "User"}
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              {user?.role
                ? formatStatus(user.role)
                : "Signed in"}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ---------------- STAT CARD ----------------

function StatCard({
  label,
  value,
  caption,
  icon,
  color,
}: {
  label: string;
  value: number;
  caption: string;
  icon: string;
  color: string;
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/60">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-slate-500">
          {label}
        </p>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg transition-transform duration-300 group-hover:scale-110 ${color}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-500">
        {caption}
      </p>
    </div>
  );
}

// ---------------- WORKLOAD CARD ----------------

function TeamWorkloadCard({
  member,
}: {
  member: TeamWorkload;
}) {
  const total = member.totalTasks;

  const completedWidth =
    total > 0 ? (member.completedTasks / total) * 100 : 0;

  const progressWidth =
    total > 0 ? (member.inProgressTasks / total) * 100 : 0;

  const pendingWidth =
    total > 0 ? (member.pendingTasks / total) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {/* MEMBER DETAILS */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
            {initials(member.name)}
          </div>

          <div className="min-w-0">
            <h4 className="truncate text-sm font-bold text-slate-900">
              {member.name}
            </h4>

            <p className="mt-1 text-[11px] text-slate-500">
              {formatStatus(member.role)}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
          {total} tasks
        </span>
      </div>

      {/* TASK COUNTS */}
      <div className="mt-6 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-emerald-50 p-3">
          <p className="text-[10px] font-semibold text-emerald-700">
            Completed
          </p>

          <p className="mt-2 text-xl font-bold text-emerald-800">
            {member.completedTasks}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3">
          <p className="text-[10px] font-semibold text-blue-700">
            In progress
          </p>

          <p className="mt-2 text-xl font-bold text-blue-800">
            {member.inProgressTasks}
          </p>
        </div>

        <div className="rounded-xl bg-amber-50 p-3">
          <p className="text-[10px] font-semibold text-amber-700">
            Pending
          </p>

          <p className="mt-2 text-xl font-bold text-amber-800">
            {member.pendingTasks}
          </p>
        </div>
      </div>

      {/* TASK DISTRIBUTION */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between text-[11px]">
          <span className="font-medium text-slate-500">
            Task distribution
          </span>

          <span className="font-bold text-slate-700">
            {total} total
          </span>
        </div>

        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-emerald-500 transition-all duration-500"
            style={{ width: `${completedWidth}%` }}
          />

          <div
            className="bg-blue-500 transition-all duration-500"
            style={{ width: `${progressWidth}%` }}
          />

          <div
            className="bg-amber-400 transition-all duration-500"
            style={{ width: `${pendingWidth}%` }}
          />
        </div>

        {total === 0 && (
          <p className="mt-3 text-xs text-slate-400">
            No tasks assigned to this member.
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------- DASHBOARD ----------------

async function DashboardContent() {
  await connection();

  const currentUser = await getCurrentUser();

  const [projects, summary, teamMembers] = await Promise.all([
    getProjects(),
    getDashboardSummary(),
    currentUser?.role === "EMPLOYEE"
      ? Promise.resolve(0)
      : getUsersCount(),
  ]);

  const activeProjects = projects.filter(
    (project) => project.status === "ACTIVE"
  );

  const stats = [
    {
      label: "Total Projects",
      value: projects.length,
      caption: "Projects available to you",
      icon: "▦",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Total Tasks",
      value: summary.totalTasks,
      caption: "Parent tasks in your view",
      icon: "☑",
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Completed Tasks",
      value: summary.completedTasks,
      caption: `${summary.completionPercentage}% completion`,
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    ...(currentUser?.role === "EMPLOYEE"
      ? []
      : [
          {
            label: "Team Members",
            value: teamMembers,
            caption: "Active workspace users",
            icon: "♙",
            color: "bg-amber-50 text-amber-700",
          },
        ]),
  ];

  const priorities = [
    {
      label: "Urgent",
      count: summary.priorityOverview.urgent,
      color: "bg-rose-500",
      text: "text-rose-700",
      background: "bg-rose-50",
    },
    {
      label: "High",
      count: summary.priorityOverview.high,
      color: "bg-orange-500",
      text: "text-orange-700",
      background: "bg-orange-50",
    },
    {
      label: "Medium",
      count: summary.priorityOverview.medium,
      color: "bg-amber-500",
      text: "text-amber-700",
      background: "bg-amber-50",
    },
    {
      label: "Low",
      count: summary.priorityOverview.low,
      color: "bg-emerald-500",
      text: "text-emerald-700",
      background: "bg-emerald-50",
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f7fb] text-slate-900">
      <Sidebar user={currentUser} />

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="sticky top-0 z-40 shrink-0">
          <Navbar />
        </div>

        {/* DASHBOARD HEADER */}
        <div className="border-b border-slate-200 bg-white px-5 py-7 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600">
                Workspace overview
              </p>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Dashboard
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Welcome back
                {currentUser ? `, ${currentUser.firstName}` : ""}.
                Here's your workspace at a glance.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Signed in as
              </p>

              <p className="mt-1 text-sm font-bold text-slate-800">
                {currentUser?.role
                  ? formatStatus(currentUser.role)
                  : "User"}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1600px] space-y-8 p-5 sm:p-8 xl:p-9">

          {/* KPI CARDS */}
          <section>
            <div className="mb-5">
              <h3 className="text-lg font-bold tracking-tight text-slate-950">
                Workspace performance
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Key metrics and current activity
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((item) => (
                <StatCard key={item.label} {...item} />
              ))}
            </div>
          </section>

          {/* ACTIVE PROJECTS AND TASK COMPLETION */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

            {/* ACTIVE PROJECTS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-950">
                    Active projects
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Projects currently in progress
                  </p>
                </div>

                <a
                  href="/projects"
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                >
                  View all →
                </a>
              </div>

              <div className="space-y-3">
                {activeProjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
                    No active projects available.
                  </div>
                ) : (
                  activeProjects.map((project) => (
                    <a
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className="group block rounded-xl border border-slate-200 p-4 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/30 hover:shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-700">
                          ▦
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900 transition group-hover:text-blue-700">
                              {project.name}
                            </h4>

                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                              {formatStatus(project.status)}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
                            {project.description || "No description provided"}
                          </p>

                          <div className="mt-4 flex flex-wrap gap-6 text-xs text-slate-500">
                            <span>
                              <strong className="text-slate-800">
                                {project._count?.tasks ?? 0}
                              </strong>{" "}
                              Tasks
                            </span>

                            <span>
                              <strong className="text-slate-800">
                                {project._count?.members ?? 0}
                              </strong>{" "}
                              Members
                            </span>
                          </div>
                        </div>

                        <span className="pt-2 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600">
                          →
                        </span>
                      </div>
                    </a>
                  ))
                )}
              </div>
            </div>

            {/* TASK COMPLETION */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="text-base font-bold text-slate-950">
                Task completion
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Overall progress across visible tasks
              </p>

              <div className="my-8 flex justify-center">
                <div
                  className="flex h-40 w-40 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#2563eb 0% ${summary.completionPercentage}%, #e2e8f0 ${summary.completionPercentage}% 100%)`,
                  }}
                >
                  <div className="flex h-[126px] w-[126px] flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                      {summary.completionPercentage}%
                    </span>

                    <span className="mt-1 text-[11px] text-slate-500">
                      Completed
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: "Completed",
                    value: summary.completedTasks,
                    color: "bg-emerald-500",
                  },
                  {
                    label: "In progress",
                    value: summary.inProgressTasks,
                    color: "bg-blue-500",
                  },
                  {
                    label: "Pending",
                    value: summary.pendingTasks,
                    color: "bg-amber-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      {item.label}
                    </div>

                    <span className="text-xs font-bold text-slate-800">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* TASK PRIORITY OVERVIEW */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6">
              <h3 className="text-base font-bold text-slate-950">
                Task priority overview
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Distribution by priority level
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {priorities.map((item) => {
                const percentage =
                  summary.totalTasks > 0
                    ? (item.count / summary.totalTasks) * 100
                    : 0;

                return (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-100 p-4 transition hover:border-slate-200 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">
                        {item.label}
                      </span>

                      <span
                        className={`rounded-lg px-3 py-1.5 text-xl font-bold ${item.text} ${item.background}`}
                      >
                        {item.count}
                      </span>
                    </div>

                    <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="mt-2 text-[10px] text-slate-400">
                      {percentage.toFixed(0)}% of visible tasks
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

// TEAM WORKLOAD
          <section>
            <div className="mb-5">
              <h3 className="text-lg font-bold tracking-tight text-slate-950">
                Team workload
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Task distribution and progress across team members
              </p>
            </div>

            {summary.teamWorkload.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                No team workload data available.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {summary.teamWorkload.map((member) => (
                  <TeamWorkloadCard
                    key={member.userId}
                    member={member}
                  />
                ))}
              </div>
            )}
          </section>

          {/* OVERDUE TASKS */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h3 className="text-base font-bold tracking-tight text-slate-950">
                  Overdue tasks
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Tasks that have passed their due dates
                </p>
              </div>

              <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
                {summary.overdueTaskCount} overdue
              </span>
            </div>

            {summary.overdueTasks.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-lg text-emerald-600">
                  ✓
                </div>

                <p className="mt-3 text-sm font-semibold text-emerald-700">
                  No overdue tasks
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  All tasks are within their deadlines.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {summary.overdueTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {task.title}
                      </h4>

                      <p className="mt-1 text-xs text-slate-500">
                        {task.project.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Assigned to:{" "}
                        {task.assignee
                          ? `${task.assignee.firstName} ${task.assignee.lastName}`
                          : "Unassigned"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-bold ring-1 ${priorityStyle(task.priority)}`}
                      >
                        {task.priority}
                      </span>

                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          Due date
                        </p>

                        <p className="text-xs font-semibold text-rose-600">
                          {formatDate(task.dueDate)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* RECENT TASKS */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h3 className="text-base font-bold tracking-tight text-slate-950">
                  Recent tasks
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Latest tasks across your projects
                </p>
              </div>

              <a
                href="/tasks"
                className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
              >
                View all →
              </a>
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
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-9 text-center text-sm text-slate-500"
                      >
                        No tasks available.
                      </td>
                    </tr>
                  ) : (
                    summary.recentTasks.map((task) => (
                      <tr
                        key={task.id}
                        className="border-t border-slate-100 transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {task.title}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {task.project?.name ?? "No project"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${priorityStyle(task.priority)}`}
                          >
                            {task.priority}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle(task.status)}`}
                          >
                            {formatStatus(task.status)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
}

// ---------------- HOME ----------------

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <p className="mt-3 text-sm text-slate-500">
              Loading dashboard...
            </p>
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
