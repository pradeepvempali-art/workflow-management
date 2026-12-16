
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import ProjectMemberForm from "./project-member-form";
import ProjectMemberActions from "./project-member-actions";
import ActivityLogs from "./activity-logs";

type ProjectMember = {
  id: string;
  role: "OWNER" | "MANAGER" | "MEMBER";
  joinedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    isActive: boolean;
  };
};

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  startDate: string | null;
  dueDate: string | null;
  createdBy: {
    firstName: string;
    lastName: string;
    email: string;
  };
  team: {
    id: string;
    name: string;
  } | null;
  members: ProjectMember[];
  _count: {
    members: number;
    tasks: number;
  };
};

async function getProject(id: string): Promise<Project> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    throw new Error("Please login to view project details");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(
    `${backendUrl}/api/projects/${id}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message || "Failed to fetch project details"
    );
  }

  return response.json();
}

function getStatusStyle(status: string) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "COMPLETED":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "ON_HOLD":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "ARCHIVED":
      return "bg-slate-100 text-slate-600 ring-slate-200";
    default:
      return "bg-violet-50 text-violet-700 ring-violet-200";
  }
}

function getRoleStyle(role: string) {
  switch (role) {
    case "OWNER":
      return "bg-violet-50 text-violet-700 ring-violet-200";
    case "MANAGER":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function formatDate(date: string | null) {
  if (!date) return "Not set";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not set";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

async function ProjectDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);

  const existingMemberIds = project.members.map(
    (member) => member.user.id
  );

  return (
    <main className="min-h-full w-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1500px] space-y-6">

        {/* BREADCRUMB */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Link
                href="/projects"
                className="transition hover:text-blue-600"
              >
                Projects
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-800">
                Project Details
              </span>
            </div>
          </div>

          <Link
            href="/projects"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <span>←</span>
            Back to Projects
          </Link>
        </div>

        {/* PROJECT OVERVIEW */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500" />

          <div className="p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
              <div className="flex min-w-0 gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-2xl font-bold text-white shadow-lg shadow-blue-200">
                  {project.name.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                    Project Workspace
                  </p>

                  <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {project.name}
                  </h1>

                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                    {project.description || "No project description has been added yet."}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ring-1 ${getStatusStyle(project.status)}`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                {project.status.replaceAll("_", " ")}
              </span>
            </div>

            <div className="mt-7 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Assigned Team
                </p>
                <p className="mt-2 font-semibold text-slate-800">
                  {project.team?.name || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Project Owner
                </p>
                <p className="mt-2 font-semibold text-slate-800">
                  {project.createdBy.firstName} {project.createdBy.lastName}
                </p>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {project.createdBy.email}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Start Date
                </p>
                <p className="mt-2 font-semibold text-slate-800">
                  {formatDate(project.startDate)}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Due Date
                </p>
                <p className="mt-2 font-semibold text-slate-800">
                  {formatDate(project.dueDate)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Members
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {project._count.members}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  People working on this project
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>
          </div>

          <div className="group rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Tasks
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {project._count.tasks}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tasks linked to this project
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6"
                >
                  <path d="M9 11l3 3L22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* PROJECT MEMBERS */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Project Members
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage people and their roles in this project.
              </p>
            </div>

            <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
              {project.members.length} {project.members.length === 1 ? "Member" : "Members"}
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {project.members.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-xl text-slate-500">
                  <span>♙</span>
                </div>
                <p className="mt-3 font-semibold text-slate-800">
                  No project members yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Add members to start collaborating on this project.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {project.members.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-md sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-sm">
                          {getInitials(
                            member.user.firstName,
                            member.user.lastName
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {member.user.firstName} {member.user.lastName}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {member.user.email}
                          </p>
                          <span
                            className={`mt-2 inline-flex items-center gap-1.5 text-xs font-medium ${
                              member.user.isActive
                                ? "text-emerald-700"
                                : "text-red-600"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              member.user.isActive
                                ? "bg-emerald-500"
                                : "bg-red-500"
                            }`} />
                            {member.user.isActive ? "Active account" : "Inactive account"}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${getRoleStyle(member.role)}`}>
                          {member.role}
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                          {member.user.role}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <ProjectMemberActions
                        projectId={project.id}
                        userId={member.user.id}
                        currentRole={member.role}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ADD PROJECT MEMBER */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Team Collaboration
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Invite another active user to join this project.
            </p>
          </div>

          <ProjectMemberForm
            projectId={project.id}
            existingMemberIds={existingMemberIds}
          />
        </section>

        {/* ACTIVITY HISTORY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <h2 className="text-lg font-bold text-slate-900">
              Project Activity
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Track recent changes and actions in this project.
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <ActivityLogs projectId={project.id} />
          </div>
        </section>

      </div>
    </main>
  );
}

export default function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <span className="ml-3 text-sm font-medium text-slate-500">
            Loading project details...
          </span>
        </div>
      }
    >
      <ProjectDetailsContent params={params} />
    </Suspense>
  );
}
