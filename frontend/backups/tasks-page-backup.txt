
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CreateTaskModal from "./create-task-modal";
import TaskActions from "./task-actions";

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type CurrentUser = {
  userId: string;
  role: UserRole;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  projectId: string;
  creatorId: string;
  assigneeId: string | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  project: {
    id: string;
    name: string;
    status: string;
  };
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  _count?: {
    subtasks: number;
    comments: number;
  };
};

// ---------------- AUTHENTICATION ----------------

async function getCurrentUser(): Promise<CurrentUser> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  try {
    const tokenParts = accessToken.split(".");

    if (tokenParts.length !== 3) {
      throw new Error("Invalid token");
    }

    const payload = JSON.parse(
      Buffer.from(tokenParts[1], "base64url").toString("utf8"),
    );

    if (
      typeof payload.sub !== "string" ||
      !["ADMIN", "MANAGER", "EMPLOYEE"].includes(payload.role)
    ) {
      throw new Error("Invalid user information");
    }

    return {
      userId: payload.sub,
      role: payload.role as UserRole,
    };
  } catch {
    redirect("/login");
  }
}

// ---------------- FETCH TASKS ----------------

async function getTasks(): Promise<Task[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  const API_URL = process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(`${API_URL}/api/tasks`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }

  if (response.status === 403) {
    throw new Error("You do not have permission to view tasks");
  }

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Tasks API error:", response.status, errorText);
    throw new Error("Failed to fetch tasks");
  }

  return response.json();
}

// ---------------- HELPERS ----------------

function formatStatus(status: string) {
  switch (status) {
    case "TODO":
      return "To Do";
    case "IN_PROGRESS":
      return "In Progress";
    case "IN_REVIEW":
      return "In Review";
    case "DONE":
      return "Completed";
    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "TODO":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "IN_REVIEW":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "DONE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "LOW":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "HIGH":
      return "bg-orange-50 text-orange-700 ring-orange-200";
    case "URGENT":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function formatDate(date: string | null) {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

// ---------------- STATISTICS CARD ----------------

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: string;
  color: string;
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${color}`}>
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

// ---------------- TASK CARD ----------------

function TaskCard({
  task,
  currentUser,
}: {
  task: Task;
  currentUser: CurrentUser;
}) {
  const canEdit =
    currentUser.role !== "EMPLOYEE" ||
    task.assigneeId === currentUser.userId;

  const canDelete =
    currentUser.role === "ADMIN" || currentUser.role === "MANAGER";

  const isOverdue =
    task.dueDate &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
      <div
        className={`h-1.5 ${
          task.priority === "URGENT"
            ? "bg-rose-500"
            : task.priority === "HIGH"
              ? "bg-orange-500"
              : task.priority === "MEDIUM"
                ? "bg-blue-500"
                : "bg-slate-300"
        }`}
      />

      <div className="flex flex-1 flex-col p-5">
        {/* TASK TITLE */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Task
            </p>

            <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-6 text-slate-900 transition group-hover:text-blue-700">
              {task.title}
            </h3>
          </div>

          <span
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold ring-1 ${getPriorityColor(task.priority)}`}
          >
            {task.priority}
          </span>
        </div>

        {/* DESCRIPTION */}
        <p className="mt-3 line-clamp-2 min-h-[40px] text-xs leading-5 text-slate-500">
          {task.description || "No description available for this task."}
        </p>

        {/* PROJECT */}
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Project
          </p>

          <p className="mt-1 truncate text-sm font-semibold text-slate-800">
            {task.project?.name || "Not assigned"}
          </p>
        </div>

        {/* ASSIGNEE AND CREATOR */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700">
              {task.assignee
                ? getInitials(
                    task.assignee.firstName,
                    task.assignee.lastName,
                  )
                : "—"}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Assignee
              </p>

              <p className="truncate text-xs font-bold text-slate-800">
                {task.assignee
                  ? `${task.assignee.firstName} ${task.assignee.lastName}`
                  : "Unassigned"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">
              {getInitials(
                task.creator.firstName,
                task.creator.lastName,
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Created by
              </p>

              <p className="truncate text-xs font-bold text-slate-800">
                {task.creator.firstName} {task.creator.lastName}
              </p>
            </div>
          </div>
        </div>

        {/* STATUS */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <span
            className={`rounded-full px-3 py-1.5 text-[10px] font-bold ring-1 ${getStatusColor(task.status)}`}
          >
            {formatStatus(task.status)}
          </span>

          {isOverdue ? (
            <span className="rounded-full bg-rose-50 px-3 py-1.5 text-[10px] font-bold text-rose-700">
              Overdue
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-slate-400">
              Due: {formatDate(task.dueDate)}
            </span>
          )}
        </div>

        {/* DATES */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-semibold text-slate-400">
              Start Date
            </p>

            <p className="mt-1 text-xs font-semibold text-slate-700">
              {formatDate(task.startDate)}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-slate-400">
              Due Date
            </p>

            <p
              className={`mt-1 text-xs font-semibold ${
                isOverdue ? "text-rose-600" : "text-slate-700"
              }`}
            >
              {formatDate(task.dueDate)}
            </p>
          </div>
        </div>

        {/* SUBTASKS AND COMMENTS */}
        <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="text-blue-600">☷</span>
            {task._count?.subtasks ?? 0} Subtasks
          </span>

          <span className="flex items-center gap-1.5">
            <span className="text-violet-600">▤</span>
            {task._count?.comments ?? 0} Comments
          </span>
        </div>

        {/* ACTIONS */}
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Link
            href={`/tasks/${task.id}`}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
          >
            View Details →
          </Link>

          <TaskActions
            taskId={task.id}
            canEdit={canEdit}
            canDelete={canDelete}
          />
        </div>
      </div>
    </article>
  );
}

// ---------------- TASKS CONTENT ----------------

async function TasksContent({
  currentUser,
}: {
  currentUser: CurrentUser;
}) {
  const tasks = await getTasks();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(
    (task) => task.status === "DONE"
  ).length;
  const inProgressTasks = tasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;
  const pendingTasks = tasks.filter(
    (task) => task.status === "TODO" || task.status === "IN_REVIEW"
  ).length;

  const stats = [
    {
      title: "Total Tasks",
      value: totalTasks,
      description: "Tasks available in your view",
      icon: "▤",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Completed",
      value: completedTasks,
      description: "Successfully completed tasks",
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "In Progress",
      value: inProgressTasks,
      description: "Tasks currently being worked on",
      icon: "◷",
      color: "bg-violet-50 text-violet-700",
    },
    {
      title: "Pending",
      value: pendingTasks,
      description: "Tasks waiting for action",
      icon: "○",
      color: "bg-amber-50 text-amber-700",
    },
  ];

  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      task.status !== "DONE" &&
      new Date(task.dueDate).getTime() <
        new Date().setHours(0, 0, 0, 0)
  ).length;

  return (
    <div className="space-y-8">
      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      {/* TASK DIRECTORY */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {currentUser.role === "EMPLOYEE"
                  ? "My Tasks"
                  : "All Tasks"}
              </h2>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {totalTasks} tasks
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Track progress, manage assignments and stay on top of deadlines.
            </p>
          </div>

          {overdueTasks > 0 && (
            <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {overdueTasks} overdue {overdueTasks === 1 ? "task" : "tasks"}
            </span>
          )}
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
              ▤
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-800">
              No tasks available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {currentUser.role === "EMPLOYEE"
                ? "You don't have any tasks assigned yet."
                : "Create your first task to start tracking project progress."}
            </p>

            {currentUser.role !== "EMPLOYEE" && (
              <div className="mt-5 flex justify-center">
                <CreateTaskModal />
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                currentUser={currentUser}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------- MAIN PAGE ----------------

async function TasksPageContent() {
  const currentUser = await getCurrentUser();

  const canCreateTask =
    currentUser.role === "ADMIN" || currentUser.role === "MANAGER";

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">

        {/* HEADER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111c3d] via-[#1e3a8a] to-[#2563eb] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-white/[0.04]" />

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-200">
                <span>Workspace</span>
                <span>/</span>
                <span>Task Management</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                {currentUser.role === "EMPLOYEE"
                  ? "My Tasks"
                  : "Tasks Management"}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Organize work, manage assignments and monitor project
                progress from one place.
              </p>
            </div>

            {canCreateTask && <CreateTaskModal />}
          </div>
        </section>

        {/* TASKS */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading tasks...
            </div>
          }
        >
          <TasksContent currentUser={currentUser} />
        </Suspense>

       

        {/* FOOTER */}
        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Workflow Management</span>
          <span>Task Management Workspace</span>
        </footer>
      </div>
    </main>
  );
}

// ---------------- PAGE EXPORT ----------------

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <p className="mt-3 text-sm text-slate-500">
              Loading tasks page...
            </p>
          </div>
        </div>
      }
    >
      <TasksPageContent />
    </Suspense>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CreateTaskModal from "./create-task-modal";
import TaskActions from "./task-actions";
import TaskFilters, { type TaskFilterValues } from "./task-filters";
import KanbanBoard from "./kanban-board";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type CurrentUser = {
  userId: string;
  role: UserRole;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  projectId: string;
  creatorId: string;
  assigneeId: string | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  project: {
    id: string;
    name: string;
    status: string;
  };
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  _count?: {
    subtasks: number;
    comments: number;
  };
};

// ---------------- AUTHENTICATION ----------------

async function getCurrentUser(): Promise<CurrentUser> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  try {
    const tokenParts = accessToken.split(".");

    if (tokenParts.length !== 3) {
      throw new Error("Invalid token");
    }

    const payload = JSON.parse(
      Buffer.from(tokenParts[1], "base64url").toString("utf8"),
    );

    if (
      typeof payload.sub !== "string" ||
      !["ADMIN", "MANAGER", "EMPLOYEE"].includes(payload.role)
    ) {
      throw new Error("Invalid user information");
    }

    return {
      userId: payload.sub,
      role: payload.role as UserRole,
    };
  } catch {
    redirect("/login");
  }
}

// ---------------- FETCH TASKS ----------------

function readFilters(params: Record<string, string | string[] | undefined>): TaskFilterValues {
  const get = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };

  return {
    search: get("search"),
    status: get("status"),
    priority: get("priority"),
    projectId: get("projectId"),
    assigneeId: get("assigneeId"),
    due: get("due"),
    view: get("view") === "board" ? "board" : "grid",
  };
}

function toBackendQuery(filters: TaskFilterValues) {
  const params = new URLSearchParams();
  (["search", "status", "priority", "projectId", "assigneeId", "due"] as const).forEach(
    (key) => {
      if (filters[key]) params.set(key, filters[key]);
    },
  );
  const query = params.toString();
  return query ? `?${query}` : "";
}

// Options for the project and assignee dropdowns
async function getFilterOptions(role: UserRole) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;
  const API_URL = process.env.BACKEND_URL || "http://localhost:4000";
  const headers = { Authorization: `Bearer ${accessToken}` };

  async function load<T>(path: string): Promise<T[]> {
    try {
      const response = await fetch(`${API_URL}${path}`, { headers, cache: "no-store" });
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  const [projects, users] = await Promise.all([
    load<{ id: string; name: string }>("/api/projects"),
    role === "EMPLOYEE"
      ? Promise.resolve([])
      : load<{ id: string; firstName: string; lastName: string; isActive: boolean }>(
          "/api/users",
        ),
  ]);

  return {
    projects: projects.map((project) => ({ id: project.id, name: project.name })),
    assignees: users
      .filter((user) => user.isActive)
      .map((user) => ({ id: user.id, name: `${user.firstName} ${user.lastName}` })),
  };
}

async function getTasks(query = ""): Promise<Task[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  const API_URL = process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(`${API_URL}/api/tasks${query}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }

  if (response.status === 403) {
    throw new Error("You do not have permission to view tasks");
  }

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Tasks API error:", response.status, errorText);
    throw new Error("Failed to fetch tasks");
  }

  return response.json();
}

// ---------------- HELPERS ----------------

function formatStatus(status: string) {
  switch (status) {
    case "TODO":
      return "To Do";
    case "IN_PROGRESS":
      return "In Progress";
    case "IN_REVIEW":
      return "In Review";
    case "DONE":
      return "Completed";
    default:
      return status.replaceAll("_", " ");
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "TODO":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "IN_REVIEW":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "DONE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "LOW":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "HIGH":
      return "bg-orange-50 text-orange-700 ring-orange-200";
    case "URGENT":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function formatDate(date: string | null) {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

// ---------------- STATISTICS CARD ----------------

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: string;
  color: string;
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${color}`}>
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

// ---------------- TASK CARD ----------------

function TaskCard({
  task,
  currentUser,
}: {
  task: Task;
  currentUser: CurrentUser;
}) {
  const canEdit =
    currentUser.role !== "EMPLOYEE" ||
    task.assigneeId === currentUser.userId;

  const canDelete =
    currentUser.role === "ADMIN" || currentUser.role === "MANAGER";

  const isOverdue =
    task.dueDate &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
      <div
        className={`h-1.5 ${
          task.priority === "URGENT"
            ? "bg-rose-500"
            : task.priority === "HIGH"
              ? "bg-orange-500"
              : task.priority === "MEDIUM"
                ? "bg-blue-500"
                : "bg-slate-300"
        }`}
      />

      <div className="flex flex-1 flex-col p-5">
        {/* TASK TITLE */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Task
            </p>

            <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-6 text-slate-900 transition group-hover:text-blue-700">
              {task.title}
            </h3>
          </div>

          <span
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold ring-1 ${getPriorityColor(task.priority)}`}
          >
            {task.priority}
          </span>
        </div>

        {/* DESCRIPTION */}
        <p className="mt-3 line-clamp-2 min-h-[40px] text-xs leading-5 text-slate-500">
          {task.description || "No description available for this task."}
        </p>

        {/* PROJECT */}
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Project
          </p>

          <p className="mt-1 truncate text-sm font-semibold text-slate-800">
            {task.project?.name || "Not assigned"}
          </p>
        </div>

        {/* ASSIGNEE AND CREATOR */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700">
              {task.assignee
                ? getInitials(
                    task.assignee.firstName,
                    task.assignee.lastName,
                  )
                : "—"}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Assignee
              </p>

              <p className="truncate text-xs font-bold text-slate-800">
                {task.assignee
                  ? `${task.assignee.firstName} ${task.assignee.lastName}`
                  : "Unassigned"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">
              {getInitials(
                task.creator.firstName,
                task.creator.lastName,
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Created by
              </p>

              <p className="truncate text-xs font-bold text-slate-800">
                {task.creator.firstName} {task.creator.lastName}
              </p>
            </div>
          </div>
        </div>

        {/* STATUS */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <span
            className={`rounded-full px-3 py-1.5 text-[10px] font-bold ring-1 ${getStatusColor(task.status)}`}
          >
            {formatStatus(task.status)}
          </span>

          {isOverdue ? (
            <span className="rounded-full bg-rose-50 px-3 py-1.5 text-[10px] font-bold text-rose-700">
              Overdue
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-slate-400">
              Due: {formatDate(task.dueDate)}
            </span>
          )}
        </div>

        {/* DATES */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-semibold text-slate-400">
              Start Date
            </p>

            <p className="mt-1 text-xs font-semibold text-slate-700">
              {formatDate(task.startDate)}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-slate-400">
              Due Date
            </p>

            <p
              className={`mt-1 text-xs font-semibold ${
                isOverdue ? "text-rose-600" : "text-slate-700"
              }`}
            >
              {formatDate(task.dueDate)}
            </p>
          </div>
        </div>

        {/* SUBTASKS AND COMMENTS */}
        <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="text-blue-600">☷</span>
            {task._count?.subtasks ?? 0} Subtasks
          </span>

          <span className="flex items-center gap-1.5">
            <span className="text-violet-600">▤</span>
            {task._count?.comments ?? 0} Comments
          </span>
        </div>

        {/* ACTIONS */}
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Link
            href={`/tasks/${task.id}`}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
          >
            View Details →
          </Link>

          <TaskActions
            taskId={task.id}
            canEdit={canEdit}
            canDelete={canDelete}
          />
        </div>
      </div>
    </article>
  );
}

// ---------------- TASKS CONTENT ----------------

async function TasksContent({
  currentUser,
  filters,
}: {
  currentUser: CurrentUser;
  filters: TaskFilterValues;
}) {
  const [tasks, options] = await Promise.all([
    getTasks(toBackendQuery(filters)),
    getFilterOptions(currentUser.role),
  ]);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.projectId ||
      filters.assigneeId ||
      filters.due,
  );

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(
    (task) => task.status === "DONE"
  ).length;
  const inProgressTasks = tasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;
  const pendingTasks = tasks.filter(
    (task) => task.status === "TODO" || task.status === "IN_REVIEW"
  ).length;

  const stats = [
    {
      title: "Total Tasks",
      value: totalTasks,
      description: "Tasks available in your view",
      icon: "▤",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Completed",
      value: completedTasks,
      description: "Successfully completed tasks",
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "In Progress",
      value: inProgressTasks,
      description: "Tasks currently being worked on",
      icon: "◷",
      color: "bg-violet-50 text-violet-700",
    },
    {
      title: "Pending",
      value: pendingTasks,
      description: "Tasks waiting for action",
      icon: "○",
      color: "bg-amber-50 text-amber-700",
    },
  ];

  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      task.status !== "DONE" &&
      new Date(task.dueDate).getTime() <
        new Date().setHours(0, 0, 0, 0)
  ).length;

  return (
    <div className="space-y-8">
      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      {/* SEARCH AND FILTERS */}
      <TaskFilters
        values={filters}
        projects={options.projects}
        assignees={options.assignees}
        showAssigneeFilter={currentUser.role !== "EMPLOYEE"}
      />

      {/* TASK DIRECTORY */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {currentUser.role === "EMPLOYEE"
                  ? "My Tasks"
                  : "All Tasks"}
              </h2>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {totalTasks} {hasActiveFilters ? "matching" : ""} tasks
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Track progress, manage assignments and stay on top of deadlines.
            </p>
          </div>

          {overdueTasks > 0 && (
            <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {overdueTasks} overdue {overdueTasks === 1 ? "task" : "tasks"}
            </span>
          )}
        </div>

        {tasks.length === 0 && hasActiveFilters ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <h3 className="text-base font-bold text-slate-800">
              No tasks match these filters
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try a different search, or clear the filters above.
            </p>
          </div>
        ) : filters.view === "board" ? (
          <KanbanBoard
            tasks={tasks}
            currentUserId={currentUser.userId}
            isManager={currentUser.role !== "EMPLOYEE"}
          />
        ) : tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
              ▤
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-800">
              No tasks available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {currentUser.role === "EMPLOYEE"
                ? "You don't have any tasks assigned yet."
                : "Create your first task to start tracking project progress."}
            </p>

            {currentUser.role !== "EMPLOYEE" && (
              <div className="mt-5 flex justify-center">
                <CreateTaskModal />
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                currentUser={currentUser}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------- MAIN PAGE ----------------

async function TasksPageContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [currentUser, params] = await Promise.all([getCurrentUser(), searchParams]);
  const filters = readFilters(params);

  const canCreateTask =
    currentUser.role === "ADMIN" || currentUser.role === "MANAGER";

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">

        {/* HEADER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111c3d] via-[#1e3a8a] to-[#2563eb] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-white/[0.04]" />

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-200">
                <span>Workspace</span>
                <span>/</span>
                <span>Task Management</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                {currentUser.role === "EMPLOYEE"
                  ? "My Tasks"
                  : "Tasks Management"}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Organize work, manage assignments and monitor project
                progress from one place.
              </p>
            </div>

            {canCreateTask && <CreateTaskModal />}
          </div>
        </section>

        {/* TASKS */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading tasks...
            </div>
          }
        >
          <TasksContent currentUser={currentUser} filters={filters} />
        </Suspense>

       

        {/* FOOTER */}
        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Workflow Management</span>
          <span>Task Management Workspace</span>
        </footer>
      </div>
    </main>
  );
}

// ---------------- PAGE EXPORT ----------------

export default function TasksPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <p className="mt-3 text-sm text-slate-500">
              Loading tasks page...
            </p>
          </div>
        </div>
      }
    >
      <TasksPageContent searchParams={searchParams} />
    </Suspense>
  );
}
