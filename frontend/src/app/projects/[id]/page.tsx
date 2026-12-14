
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
    <main className="min-h-screen bg-slate-50 p-8">
      <Link href="/projects" className="text-blue-600 hover:underline">
        ← Back to Projects
      </Link>

      {/* Project Information */}
      <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{project.name}</h1>

          <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
            {project.status}
          </span>
        </div>

        <p className="mt-3 text-slate-600">
          {project.description || "No description"}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">Assigned Team</p>
            <p className="font-medium">
              {project.team?.name || "Not assigned"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Created By</p>
            <p className="font-medium">
              {project.createdBy.firstName} {project.createdBy.lastName}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Created By Email</p>
            <p className="font-medium">{project.createdBy.email}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Start Date</p>
            <p className="font-medium">
              {project.startDate
                ? new Date(project.startDate).toLocaleDateString()
                : "Not set"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Due Date</p>
            <p className="font-medium">
              {project.dueDate
                ? new Date(project.dueDate).toLocaleDateString()
                : "Not set"}
            </p>
          </div>
        </div>
      </div>

      {/* Project Statistics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Members</p>
          <p className="mt-2 text-3xl font-bold">
            {project._count.members}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Tasks</p>
          <p className="mt-2 text-3xl font-bold">
            {project._count.tasks}
          </p>
        </div>
      </div>

      {/* Project Members */}
      <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Project Members</h2>

        {project.members.length === 0 ? (
          <p className="mt-4 text-slate-500">
            No members added to this project yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {project.members.map((member) => (
              <div
                key={member.id}
                className="flex flex-col justify-between gap-3 rounded-lg border p-4 md:flex-row md:items-center"
              >
                <div>
                  <p className="font-medium">
                    {member.user.firstName} {member.user.lastName}
                  </p>

                  <p className="text-sm text-slate-500">
                    {member.user.email}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Account: {member.user.isActive ? "Active" : "Inactive"}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="text-sm">
                    <p>
                      Project Role: <strong>{member.role}</strong>
                    </p>

                    <p className="text-slate-500">
                      User Role: {member.user.role}
                    </p>
                  </div>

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

      {/* Add Project Member */}
      <ProjectMemberForm
        projectId={project.id}
        existingMemberIds={existingMemberIds}
      />

      {/* Project Activity Logs */}
      <ActivityLogs projectId={project.id} />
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
        <p className="p-8 text-slate-500">
          Loading project details...
        </p>
      }
    >
      <ProjectDetailsContent params={params} />
    </Suspense>
  );
}
