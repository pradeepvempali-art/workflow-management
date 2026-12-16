
import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import CreateProjectModal from "./create-project-modal";
import ProjectActions from "./project-actions";

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  startDate: string | null;
  dueDate: string | null;
  team: {
    id: string;
    name: string;
  } | null;
  _count?: {
    members: number;
    tasks: number;
  };
};

const navigation = [
  { name: "Overview", icon: "▦", href: "/" },
  { name: "Projects", icon: "▤", href: "/projects" },
  { name: "My Tasks", icon: "☑", href: "/tasks" },
  { name: "Teams", icon: "♙", href: "/teams" },
  { name: "Employees", icon: "♧", href: "/users" },
];

async function getProjects(): Promise<Project[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    throw new Error("Please login to view projects");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(`${backendUrl}/api/projects`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to fetch projects");
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

type CurrentUser = {
  role?: string;
};

async function getCurrentUserRole(): Promise<string | null> {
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

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:4000";

    const response = await fetch(
      `${backendUrl}/api/users/${encodeURIComponent(userId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );

    if (!response.ok) return null;

    const user: CurrentUser = await response.json();
    return user.role ?? null;
  } catch (error) {
    console.error("Failed to get current user role:", error);
    return null;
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

function getStatusStyle(status: Project["status"]) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "PLANNING":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "ON_HOLD":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "COMPLETED":
      return "bg-violet-50 text-violet-700 ring-violet-200";
    case "ARCHIVED":
      return "bg-slate-100 text-slate-600 ring-slate-200";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#111827] px-4 py-6 text-white md:flex">
      <Link href="/" className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold shadow-lg shadow-blue-950/30">
          W
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">WorkFlow</h1>
          <p className="text-xs text-slate-400">Management Platform</p>
        </div>
      </Link>

      <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        Workspace
      </p>

      <nav className="space-y-2">
        {navigation.map((item) => {
          const active = item.href === "/projects";

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.name}
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-slate-700 bg-slate-800/70 p-4">
        <p className="text-sm font-semibold">Need help?</p>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Contact your workspace administrator for support.
        </p>
      </div>
    </aside>
  );
}

async function ProjectsContent({ role }: { role: string | null }) {
  await connection();

  const projects = await getProjects();
  const canManageProjects = role === "ADMIN" || role === "MANAGER";

  const activeCount = projects.filter(
    (project) => project.status === "ACTIVE"
  ).length;

  const planningCount = projects.filter(
    (project) => project.status === "PLANNING"
  ).length;

  const completedCount = projects.filter(
    (project) => project.status === "COMPLETED"
  ).length;

  const totalTasks = projects.reduce(
    (total, project) => total + (project._count?.tasks ?? 0),
    0
  );

  const totalMembers = projects.reduce(
    (total, project) => total + (project._count?.members ?? 0),
    0
  );

  return (
    <>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Projects",
            value: projects.length,
            icon: "▦",
            color: "bg-blue-50 text-blue-600",
          },
          {
            label: "Active Projects",
            value: activeCount,
            icon: "↗",
            color: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Planning",
            value: planningCount,
            icon: "◷",
            color: "bg-amber-50 text-amber-600",
          },
          {
            label: "Completed",
            value: completedCount,
            icon: "✓",
            color: "bg-violet-50 text-violet-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {item.label}
              </p>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${item.color}`}
              >
                {item.icon}
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Tasks across projects</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalTasks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Project memberships</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalMembers}
          </p>
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              All Projects
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View and manage your workspace projects.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            {projects.length} projects
          </span>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-600">
              ▦
            </div>
            <h3 className="mt-4 font-semibold text-slate-900">
              No projects yet
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {canManageProjects
                ? "Create your first project to get started."
                : "No projects are available in your workspace yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
              >
                <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500" />

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
                        ▦
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-slate-900">
                          {project.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Project workspace
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ring-inset ${getStatusStyle(
                        project.status
                      )}`}
                    >
                      {project.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="mt-5 min-h-10 text-sm leading-5 text-slate-500">
                    {project.description || "No project description provided."}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Members
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {project._count?.members ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Tasks
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {project._count?.tasks ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Team
                      </p>
                      <p className="mt-1 truncate text-sm font-bold text-slate-900">
                        {project.team?.name || "Unassigned"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Start date</span>
                      <span className="font-medium text-slate-700">
                        {formatDate(project.startDate)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Due date</span>
                      <span className="font-medium text-slate-700">
                        {formatDate(project.dueDate)}
                      </span>
                    </div>
                  </div>

                  {canManageProjects && (
                    <div className="mt-5">
                      <ProjectActions projectId={project.id} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default async function ProjectsPage() {
  const role = await getCurrentUserRole();
  const canManageProjects = role === "ADMIN" || role === "MANAGER";

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Sidebar />

      <main className="min-h-screen md:ml-64">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur md:px-8">
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              WorkFlow Management
            </h1>
            <p className="text-xs text-slate-500">
              Manage your workspace efficiently
            </p>
          </div>

          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">
              Project Workspace
            </p>
            <p className="text-xs text-slate-500">
              Manage and track delivery
            </p>
          </div>
        </header>

        <div className="space-y-7 p-5 md:p-8">
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                Workspace / Projects
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                Projects
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Plan, organize and monitor your project delivery.
              </p>
            </div>
          </section>

         

          <Suspense
            fallback={
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading projects...
              </div>
            }
          >
            <ProjectsContent role={role} />
          </Suspense>
        </div>
        {canManageProjects && <CreateProjectModal />}
      </main>
    </div>
  );
}
