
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
      // Keep the default error message.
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
    ? new Date(date).toLocaleDateString("en-IN")
    : "Not set";
}

function TaskAccessErrorPage({
  status,
}: {
  status: number;
}) {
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
      <div className="w-full max-w-md rounded-xl border bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl text-red-600">
          {isForbidden ? "🔒" : isNotFound ? "🔍" : "⚠️"}
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-800">
          {title}
        </h1>

        <p className="mt-3 text-slate-600">
          {message}
        </p>

        {isForbidden && (
          <p className="mt-2 text-sm text-slate-400">
            Error 403 — Forbidden
          </p>
        )}

        <Link
          href="/tasks"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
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

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">

        {/* Back Navigation */}
        <Link
          href="/tasks"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Tasks
        </Link>

        {/* Task Details */}
        <div className="mt-6 rounded-xl border bg-white p-8 shadow-sm">

          {/* Task Title and Status */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">
                {task.title}
              </h1>

              <p className="mt-2 text-slate-500">
                {task.description || "No description provided"}
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
              {task.status.replace("_", " ")}
            </span>
          </div>

          {/* Task Information */}
          <div className="mt-8 grid gap-6 sm:grid-cols-2">

            <div>
              <p className="text-sm text-slate-500">Priority</p>
              <p className="mt-1 font-semibold">
                {task.priority}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Project</p>
              <p className="mt-1 font-semibold">
                {task.project.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Creator</p>
              <p className="mt-1 font-semibold">
                {task.creator.firstName} {task.creator.lastName}
              </p>
              <p className="text-sm text-slate-500">
                {task.creator.email}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Assignee</p>
              <p className="mt-1 font-semibold">
                {task.assignee
                  ? `${task.assignee.firstName} ${task.assignee.lastName}`
                  : "Unassigned"}
              </p>

              {task.assignee && (
                <p className="text-sm text-slate-500">
                  {task.assignee.email}
                </p>
              )}
            </div>

            <div>
              <p className="text-sm text-slate-500">Start Date</p>
              <p className="mt-1 font-semibold">
                {formatDate(task.startDate)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Due Date</p>
              <p className="mt-1 font-semibold">
                {formatDate(task.dueDate)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Completed At</p>
              <p className="mt-1 font-semibold">
                {formatDate(task.completedAt)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Project Status</p>
              <p className="mt-1 font-semibold">
                {task.project.status}
              </p>
            </div>

          </div>

          {/* Subtask Management */}
          <SubtasksSection
            taskId={task.id}
            userRole={currentUser.role}
            userId={currentUser.userId}
          />

          {/* Comment Management */}
          <CommentsSection
            taskId={task.id}
            authorId={task.creator.id}
            initialComments={task.comments}
          />

          {/* Created and Updated Information */}
          <div className="mt-8 border-t pt-6 text-sm text-slate-500">
            <p>Created: {formatDate(task.createdAt)}</p>

            <p className="mt-1">
              Last Updated: {formatDate(task.updatedAt)}
            </p>
          </div>

        </div>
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
        <p className="p-8 text-slate-500">
          Loading task details...
        </p>
      }
    >
      <TaskDetailsContent params={params} />
    </Suspense>
  );
}
