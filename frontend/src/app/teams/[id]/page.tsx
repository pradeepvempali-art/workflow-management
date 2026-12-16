
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import AddTeamMemberForm from "./add-team-member-form";
import TeamMemberActions from "./team-member-actions";

type TeamMember = {
  id: string;
  role: "LEAD" | "MEMBER";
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

type Team = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  members: TeamMember[];
};

// ---------------- FETCH TEAM ----------------

async function getTeam(id: string): Promise<Team> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(
    `${backendUrl}/api/teams/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Fetch team error:", response.status, errorText);
    throw new Error(`Failed to fetch team: ${response.status}`);
  }

  return response.json();
}

// Read the authenticated account role from the access token.
async function getCurrentUserRole(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) return null;

  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    return typeof decoded.role === "string" ? decoded.role : null;
  } catch {
    return null;
  }
}

// ---------------- HELPERS ----------------

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function accountRoleStyle(role: string) {
  if (role === "ADMIN") {
    return "bg-violet-50 text-violet-700 border-violet-200";
  }

  if (role === "MANAGER") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }

  return "bg-slate-100 text-slate-700 border-slate-200";
}

// ---------------- STAT CARD ----------------

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${color}`}>
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

// ---------------- MEMBER CARD ----------------

function MemberCard({
  member,
  teamId,
  canManageTeam,
}: {
  member: TeamMember;
  teamId: string;
  canManageTeam: boolean;
}) {
  const { user } = member;

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
      <div className="h-1.5 bg-gradient-to-r from-blue-600 to-indigo-500" />

      <div className="p-5">
        {/* PROFILE */}
        <div className="flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-base font-extrabold text-white shadow-md">
            {getInitials(user.firstName, user.lastName)}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-slate-900">
              {user.firstName} {user.lastName}
            </h3>

            <p className="mt-1 break-all text-xs text-slate-500">
              {user.email}
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  user.isActive ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />

              <span
                className={`text-[11px] font-semibold ${
                  user.isActive ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {user.isActive ? "Active account" : "Inactive account"}
              </span>
            </div>
          </div>
        </div>

        {/* ROLES */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Team role
            </p>

            <span
              className={`inline-flex rounded-lg px-3 py-1.5 text-[10px] font-bold ${
                member.role === "LEAD"
                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
              }`}
            >
              {member.role === "LEAD" ? "★ TEAM LEAD" : "MEMBER"}
            </span>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Account role
            </p>

            <span
              className={`inline-flex rounded-lg border px-3 py-1.5 text-[10px] font-bold ${accountRoleStyle(user.role)}`}
            >
              {user.role}
            </span>
          </div>
        </div>

        {/* JOINED DATE */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-400">
            Joined team
          </span>

          <span className="text-xs font-semibold text-slate-700">
            {formatDate(member.joinedAt)}
          </span>
        </div>

        {/* MEMBER ACTIONS - ADMIN AND MANAGER ONLY */}
        {canManageTeam && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Member management
            </p>

            <TeamMemberActions
              teamId={teamId}
              userId={user.id}
              currentRole={member.role}
            />
          </div>
        )}
      </div>
    </article>
  );
}

// ---------------- TEAM DETAILS CONTENT ----------------

async function TeamDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const team = await getTeam(id);
  const currentUserRole = await getCurrentUserRole();

  // Only ADMIN and MANAGER accounts can manage team membership.
  const canManageTeam =
    currentUserRole === "ADMIN" ||
    currentUserRole === "MANAGER";

  const existingMemberIds = team.members.map(
    (member) => member.user.id
  );

  const totalMembers = team.members.length;

  const teamLeads = team.members.filter(
    (member) => member.role === "LEAD"
  ).length;

  const activeMembers = team.members.filter(
    (member) => member.user.isActive
  ).length;

  const inactiveMembers = totalMembers - activeMembers;

  const stats = [
    {
      title: "Total Members",
      value: totalMembers,
      subtitle: "People in this team",
      icon: "♙",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Team Leads",
      value: teamLeads,
      subtitle: "Team leadership",
      icon: "★",
      color: "bg-amber-50 text-amber-700",
    },
    {
      title: "Active Members",
      value: activeMembers,
      subtitle: "Active user accounts",
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Inactive Members",
      value: inactiveMembers,
      subtitle: "Inactive user accounts",
      icon: "◷",
      color: "bg-rose-50 text-rose-700",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">

        {/* BACK NAVIGATION */}
        <Link
          href="/teams"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
        >
          <span className="text-lg">←</span>
          Back to Teams
        </Link>

        {/* TEAM HEADER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111c3d] via-[#1e3a8a] to-[#2563eb] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-white/[0.04]" />

          <div className="relative">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-2xl font-extrabold text-white backdrop-blur-sm">
                  {team.name.charAt(0).toUpperCase()}
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">
                    <span>Workspace</span>
                    <span>/</span>
                    <span>Teams</span>
                  </div>

                  <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {team.name}
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                    {team.description || "Manage your team members and collaboration."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Team members
                  </p>

                  <p className="mt-1 text-2xl font-extrabold">
                    {totalMembers}
                  </p>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                    Created
                  </p>

                  <p className="mt-1 text-sm font-bold">
                    {formatDate(team.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TEAM STATISTICS */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </section>

        {/* TEAM MEMBERS */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  Team Members
                </h2>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  {totalMembers} members
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Manage team members, roles and account information.
              </p>
            </div>

            <span className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
              {teamLeads} team leads
            </span>
          </div>

          {team.members.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
                ♙
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-800">
                No team members yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Add employees to start collaborating with this team.
              </p>

              {canManageTeam && (
                <a
                  href="#add-team-member"
                  className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  + Add First Member
                </a>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {team.members.map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  teamId={team.id}
                  canManageTeam={canManageTeam}
                />
              ))}
            </div>
          )}
        </section>

        {/* ADD TEAM MEMBER - ADMIN AND MANAGER ONLY */}
        {canManageTeam && (
          <section
            id="add-team-member"
          className="scroll-mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/70 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700">
              +
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Add Team Member
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Add an existing workspace employee to this team.
              </p>
            </div>
          </div>

          <div className="p-6">
            <AddTeamMemberForm
              teamId={team.id}
              existingMemberIds={existingMemberIds}
            />
          </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Workflow Management</span>
          <span>{team.name} · Team Workspace</span>
        </footer>
      </div>
    </main>
  );
}

// ---------------- PAGE EXPORT ----------------

export default function TeamDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <p className="mt-3 text-sm text-slate-500">
              Loading team details...
            </p>
          </div>
        </div>
      }
    >
      <TeamDetailsContent params={params} />
    </Suspense>
  );
}
