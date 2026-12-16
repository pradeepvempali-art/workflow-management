
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import SubtasksSection from "./subtasks-section";
import CommentsSection from "./comments-section";

const API_URL =
  `${process.env.BACKEND_URL || "http://localhost:4000"}/api`;

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type Comment = {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  project: {
    id: string;
    name: string;
    status: string;
  };
  creator: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  } | null;
  subtasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
  }[];
  comments: Comment[];
};

type CurrentUser = {
  userId: string;
  role: UserRole;
};

class TaskFetchError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TaskFetchError";
    this.status = status;
  }
}

async function getTask(id: string): Promise<Task> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    throw new TaskFetchError("Please log in to view task details", 401);
  }

  const response = await fetch(`${API_URL}/tasks/${id}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Unable to load task details";

    try {
      const errorData = await response.json();
      if (typeof errorData.message === "string") {
        message = errorData.message;
      }
    } catch {
      // Keep default error message.
    }

    throw new TaskFetchError(message, response.status);
  }

  return response.json();
}

async function getCurrentUser(): Promise<CurrentUser> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    throw new Error("Please log in");
  }

  try {
    const payload = JSON.parse(
      Buffer.from(
        token.split(".")[1],
        "base64url"
      ).toString("utf8")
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
    throw new Error("Invalid login session");
  }
}

function formatDate(date: string | null) {
  return date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Not set";
}

function getStatusStyle(status: string) {
  switch (status) {
    case "DONE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "IN_REVIEW":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function getPriorityStyle(priority: string) {
  switch (priority) {
    case "URGENT":
      return "bg-red-50 text-red-700 ring-red-200";
    case "HIGH":
      return "bg-orange-50 text-orange-700 ring-orange-200";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function InfoCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-1 truncate font-semibold text-slate-800">
            {value}
          </p>
          {detail && (
            <p className="mt-1 truncate text-xs text-slate-500">
              {detail}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskAccessErrorPage({ status }: { status: number }) {
  const isForbidden = status === 403;
  const isNotFound = status === 404;

  const title = isForbidden
    ? "Access Denied"
    : isNotFound
      ? "Task Not Found"
      : status === 401
        ? "Login Required"
        : "Unable to Load Task";

  const message = isForbidden
    ? "You don't have permission to access this task."
    : isNotFound
      ? "This task does not exist or may have been removed."
      : status === 401
        ? "Please log in to view this task."
        : "Something went wrong while loading the task. Please try again.";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-9 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-3xl">
          {isForbidden ? "🔒" : isNotFound ? "🔍" : "⚠️"}
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {message}
        </p>

        <Link
          href="/tasks"
          className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Back to Tasks
        </Link>
      </div>
    </main>
  );
}

async function TaskDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;

  let task: Task;
  let currentUser: CurrentUser;

  try {
    [task, currentUser] = await Promise.all([
      getTask(id),
      getCurrentUser(),
    ]);
  } catch (error) {
    if (error instanceof TaskFetchError) {
      return <TaskAccessErrorPage status={error.status} />;
    }
    throw error;
  }

  const statusLabel = task.status.replaceAll("_", " ");
  const priorityLabel = task.priority;
  const completed = task.status === "DONE";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Navigation */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/tasks"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
          >
            <span className="text-lg">←</span>
            Back to Tasks
          </Link>

          <span className="text-xs font-medium text-slate-400">
            Task Workspace / Details
          </span>
        </div>

        {/* Main Task Header */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-r from-blue-50 via-white to-white px-6 py-8 sm:px-9">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="max-w-3xl">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
                    Task Details
                  </span>

                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${getStatusStyle(task.status)}`}>
                    {statusLabel}
                  </span>

                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${getPriorityStyle(task.priority)}`}>
                    {priorityLabel} Priority
                  </span>
                </div>

                <h1 className="text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
                  {task.title}
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                  {task.description || "No description has been added for this task."}
                </p>
              </div>

              <div className="rounded-2xl border border-white bg-white/80 px-5 py-4 shadow-sm lg:min-w-48">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Task Progress
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {completed ? "100%" : "0%"}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${completed ? "w-full bg-emerald-500" : "w-0 bg-blue-600"}`}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {completed ? "Task completed" : "Completion based on task status"}
                </p>
              </div>
            </div>
          </div>

          {/* Task Overview */}
          <div className="p-6 sm:p-9">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Task Overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Important information and assigned responsibilities
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <InfoCard
                label="Project"
                value={task.project.name}
                detail={`Project status: ${task.project.status.replaceAll("_", " ")}`}
                icon="📁"
              />

              <InfoCard
                label="Assigned To"
                value={
                  task.assignee
                    ? `${task.assignee.firstName} ${task.assignee.lastName}`
                    : "Unassigned"
                }
                detail={task.assignee?.email || "No employee assigned"}
                icon="👤"
              />

              <InfoCard
                label="Created By"
                value={`${task.creator.firstName} ${task.creator.lastName}`}
                detail={task.creator.email}
                icon="✍️"
              />

              <InfoCard
                label="Due Date"
                value={formatDate(task.dueDate)}
                detail={task.completedAt ? `Completed: ${formatDate(task.completedAt)}` : "Task deadline"}
                icon="📅"
              />
            </div>

            {/* Schedule */}
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
              <h3 className="mb-5 font-bold text-slate-800">
                Schedule & Timeline
              </h3>

              <div className="grid gap-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Start Date
                  </p>
                  <p className="mt-2 font-semibold text-slate-800">
                    {formatDate(task.startDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Due Date
                  </p>
                  <p className="mt-2 font-semibold text-slate-800">
                    {formatDate(task.dueDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Completed At
                  </p>
                  <p className="mt-2 font-semibold text-slate-800">
                    {formatDate(task.completedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subtasks */}
        <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-xl">
              ☑️
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Subtask Management
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Break this task into smaller, manageable activities.
              </p>
            </div>
          </div>

          <SubtasksSection
            taskId={task.id}
            userRole={currentUser.role}
            userId={currentUser.userId}
          />
        </section>

        {/* Comments */}
        <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
              💬
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Discussion & Comments
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Share updates and discuss this task with your team.
              </p>
            </div>
          </div>

          <CommentsSection
            taskId={task.id}
            authorId={task.creator.id}
            initialComments={task.comments}
          />
        </section>

        {/* Audit Information */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Created On
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                {formatDate(task.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Last Updated
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                {formatDate(task.updatedAt)}
              </p>
            </div>

            <Link
              href="/tasks"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              Back to Tasks
            </Link>
          </div>
        </section>

      </div>
    </main>
  );
}

export default function TaskDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-8">
          <div className="mx-auto max-w-7xl animate-pulse space-y-5">
            <div className="h-5 w-32 rounded bg-slate-200" />
            <div className="h-64 rounded-3xl bg-white" />
            <div className="h-48 rounded-3xl bg-white" />
          </div>
        </main>
      }
    >
      <TaskDetailsContent params={params} />
    </Suspense>
  );
}
