
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { connection } from "next/server";
import EditTaskModal from "./edit-task-modal";

const API_URL = `${process.env.BACKEND_URL || "http://localhost:4000"}/api`;

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

function getRoleFromToken(token: string): UserRole | null {
  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (["ADMIN", "MANAGER", "EMPLOYEE"].includes(decoded.role)) {
      return decoded.role as UserRole;
    }

    return null;
  } catch {
    return null;
  }
}

async function getData(id: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) throw new Error("Please log in to edit tasks");

  const role = getRoleFromToken(token);
  if (!role) throw new Error("Unable to identify your account role");

  const headers = { Authorization: `Bearer ${token}` };

  const taskResponse = await fetch(`${API_URL}/tasks/${id}`, {
    headers,
    cache: "no-store",
  });

  if (taskResponse.status === 404) notFound();

  if (!taskResponse.ok) {
    throw new Error("Failed to load task details");
  }

  const task = await taskResponse.json();

  let projects = [];
  let users = [];

  if (role === "ADMIN" || role === "MANAGER") {
    const [projectsResponse, usersResponse] = await Promise.all([
      fetch(`${API_URL}/projects`, { headers, cache: "no-store" }),
      fetch(`${API_URL}/users`, { headers, cache: "no-store" }),
    ]);

    if (!projectsResponse.ok || !usersResponse.ok) {
      throw new Error("Failed to load project or user data");
    }

    [projects, users] = await Promise.all([
      projectsResponse.json(),
      usersResponse.json(),
    ]);
  }

  return { task, projects, users, role };
}

async function EditTaskContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const { task, projects, users, role } = await getData(id);

  return (
    <EditTaskModal
      taskId={id}
      task={task}
      projects={projects}
      users={users}
      role={role}
    />
  );
}

export default function EditTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
            Loading task details...
          </div>
        }
      >
        <EditTaskContent params={params} />
      </Suspense>
    </main>
  );
}
