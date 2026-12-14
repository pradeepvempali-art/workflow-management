
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CreateTaskForm from "./create-task-form";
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
      Buffer.from(tokenParts[1], "base64url").toString("utf8")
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

async function getTasks(): Promise<Task[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  const response = await fetch("http://localhost:4000/api/tasks", {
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

function getStatusColor(status: string) {
  switch (status) {
    case "TODO":
      return "bg-slate-100 text-slate-700";
    case "IN_PROGRESS":
      return "bg-blue-100 text-blue-700";
    case "IN_REVIEW":
      return "bg-yellow-100 text-yellow-700";
    case "DONE":
      return "bg-green-100 text-green-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "LOW":
      return "bg-slate-100 text-slate-700";
    case "MEDIUM":
      return "bg-blue-100 text-blue-700";
    case "HIGH":
      return "bg-orange-100 text-orange-700";
    case "URGENT":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

async function TasksContent({
  currentUser,
}: {
  currentUser: CurrentUser;
}) {
  const tasks = await getTasks();

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-semibold">
        {currentUser.role === "EMPLOYEE" ? "My Tasks" : "All Tasks"} (
        {tasks.length})
      </h2>

      {tasks.length === 0 ? (
        <p className="mt-6 text-slate-500">
          No tasks available.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => {
            const canEdit =
              currentUser.role !== "EMPLOYEE" ||
              task.assigneeId === currentUser.userId;

            const canDelete =
              currentUser.role === "ADMIN" ||
              currentUser.role === "MANAGER";

            return (
              <div
                key={task.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <h3 className="text-xl font-semibold">
                  {task.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {task.description || "No description"}
                </p>

                <div className="mt-4 space-y-3 text-sm">
                  <p>
                    Project:{" "}
                    <span className="font-medium">
                      {task.project?.name || "Not assigned"}
                    </span>
                  </p>

                  <p>
                    Assignee:{" "}
                    <span className="font-medium">
                      {task.assignee
                        ? `${task.assignee.firstName} ${task.assignee.lastName}`
                        : "Unassigned"}
                    </span>
                  </p>

                  <p>
                    Creator:{" "}
                    <span className="font-medium">
                      {task.creator.firstName} {task.creator.lastName}
                    </span>
                  </p>

                  <div>
                    Status:{" "}
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                        task.status
                      )}`}
                    >
                      {task.status.replace("_", " ")}
                    </span>
                  </div>

                  <div>
                    Priority:{" "}
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityColor(
                        task.priority
                      )}`}
                    >
                      {task.priority}
                    </span>
                  </div>

                  <p>
                    Start Date:{" "}
                    {task.startDate
                      ? new Date(task.startDate).toLocaleDateString()
                      : "Not set"}
                  </p>

                  <p>
                    Due Date:{" "}
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString()
                      : "Not set"}
                  </p>

                  <p>Subtasks: {task._count?.subtasks ?? 0}</p>
                  <p>Comments: {task._count?.comments ?? 0}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/tasks/${task.id}`}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    View Details
                  </Link>

                  <TaskActions
                    taskId={task.id}
                    canEdit={canEdit}
                    canDelete={canDelete}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

async function TasksPageContent() {
  const currentUser = await getCurrentUser();

  const canCreateTask =
    currentUser.role === "ADMIN" ||
    currentUser.role === "MANAGER";

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold">
        Tasks Management
      </h1>

      {canCreateTask && (
        <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            Create New Task
          </h2>

          <CreateTaskForm />
        </div>
      )}

      <Suspense
        fallback={
          <p className="mt-8 text-slate-500">
            Loading tasks...
          </p>
        }
      >
        <TasksContent currentUser={currentUser} />
      </Suspense>
    </main>
  );
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <p className="p-8 text-slate-500">
          Loading tasks page...
        </p>
      }
    >
      <TasksPageContent />
    </Suspense>
  );
}
