
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import TeamActions from "./team-actions";
import CreateTeamModal from "./create-team-modal";
type Team = {
  id: string;
  name: string;
  description: string | null;
  _count?: {
    members: number;
    projects: number;
  };
};

// ---------------- FETCH TEAMS ----------------

async function getTeams(): Promise<Team[]> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(`${backendUrl}/api/teams`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Teams API error:", response.status, errorText);
    throw new Error(`Failed to fetch teams: ${response.status}`);
  }

  return response.json();
}

// Read the role from the signed-in user's access token.
// This controls which management controls are displayed in the UI.
async function canManageTeams(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) return false;

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return false;

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    );

    const role = String(payload.role ?? payload.userRole ?? "").toUpperCase();
    return role === "ADMIN" || role === "MANAGER";
  } catch {
    return false;
  }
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
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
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
        {subtitle}
      </p>
    </div>
  );
}

// ---------------- TEAM CARD ----------------

function TeamCard({
  team,
  index,
  canManage,
}: {
  team: Team;
  index: number;
  canManage: boolean;
}) {
  const members = team._count?.members ?? 0;
  const projects = team._count?.projects ?? 0;

  const accents = [
    "from-blue-500 to-indigo-600",
    "from-violet-500 to-purple-600",
    "from-emerald-500 to-teal-600",
    "from-orange-500 to-amber-600",
    "from-cyan-500 to-blue-600",
    "from-pink-500 to-rose-600",
  ];

  const accent = accents[index % accents.length];

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
      {/* TOP ACCENT */}
      <div className={`h-1.5 bg-gradient-to-r ${accent}`} />

      <div className="p-6">
        {/* TEAM HEADING */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-extrabold text-white shadow-md ${accent}`}
            >
              {team.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-slate-900">
                {team.name}
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Team workspace
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700">
            TEAM
          </span>
        </div>

        {/* DESCRIPTION */}
        <p className="mt-5 min-h-[48px] text-sm leading-6 text-slate-500">
          {team.description || "No description has been added for this team yet."}
        </p>

        {/* TEAM METRICS */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="text-base">♙</span>
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Members
              </span>
            </div>

            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {members}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="text-base">▦</span>
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Projects
              </span>
            </div>

            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {projects}
            </p>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="mt-5 border-t border-slate-100 pt-5">
          <Link
            href={`/teams/${team.id}`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md"
          >
            View Team
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>

          {canManage && (
            <div className="mt-3">
              <TeamActions
                teamId={team.id}
                name={team.name}
                description={team.description}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

// ---------------- TEAMS CONTENT ----------------

async function TeamsContent({ canManage }: { canManage: boolean }) {
  const teams = await getTeams();

  const totalTeams = teams.length;

  const totalMembers = teams.reduce(
    (total, team) => total + (team._count?.members ?? 0),
    0
  );

  const totalProjects = teams.reduce(
    (total, team) => total + (team._count?.projects ?? 0),
    0
  );

  const averageMembers =
    totalTeams > 0
      ? (totalMembers / totalTeams).toFixed(1)
      : "0";

  const stats = [
    {
      title: "Total Teams",
      value: totalTeams,
      subtitle: "Teams in your workspace",
      icon: "♙",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Team Members",
      value: totalMembers,
      subtitle: "Members across all teams",
      icon: "♧",
      color: "bg-violet-50 text-violet-700",
    },
    {
      title: "Total Projects",
      value: totalProjects,
      subtitle: "Projects linked to teams",
      icon: "▦",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Average Team Size",
      value: Number(averageMembers),
      subtitle: "Members per team",
      icon: "◷",
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <>
      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      {/* TEAM DIRECTORY */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                Your Teams
              </h2>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {totalTeams} teams
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Manage team members, projects and collaboration.
            </p>
          </div>

          <span className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
            {totalMembers} total members
          </span>
        </div>

        {teams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
              ♙
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-800">
              No teams created yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Create your first team to start organizing your workspace.
            </p>

            {canManage && (
              <a
                href="#create-team"
                className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                Create Your First Team
              </a>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {teams.map((team, index) => (
              <TeamCard
                key={team.id}
                team={team}
                index={index}
                canManage={canManage}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

// ---------------- MAIN PAGE ----------------

export default async function TeamsPage() {
  const canManage = await canManageTeams();

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">

        {/* HEADER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111c3d] via-[#1e3a8a] to-[#2563eb] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-white/[0.04]" />

          <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-200">
                <span>Workspace</span>
                <span>/</span>
                <span>Organization</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Teams Management
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Build teams, organize people and bring your projects
                together in one collaborative workspace.
              </p>
            </div>

           
          </div>
        </section>

        {/* TEAM DATA */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading teams...
            </div>
          }
        >
          <TeamsContent canManage={canManage} />
        </Suspense>

        {/* CREATE TEAM - ADMIN AND MANAGER ONLY */}
        {canManage && (
          <section
          id="create-team"
          className="scroll-mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/70 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700">
              +
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Create New Team
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Create a team and add a description for its purpose.
              </p>
            </div>
          </div>

          <div className="p-6">
<CreateTeamModal />
          </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Workflow Management</span>
          <span>Teams & Collaboration</span>
        </footer>
      </div>
    </main>
  );
}
