
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import CreateTeamForm from "./create-team-form";
import TeamActions from "./team-actions";

const CREATED_BY_ID = "cmwix5a3p0000losc85gzr4dm";

type Team = {
  id: string;
  name: string;
  description: string | null;
  _count?: {
    members: number;
    projects: number;
  };
};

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

async function TeamsContent() {
  await connection();

  const teams = await getTeams();

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-semibold">All Teams</h2>

      {teams.length === 0 ? (
        <p className="mt-6 text-slate-500">
          No teams available. Create your first team.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <div
              key={team.id}
              className="rounded-xl border bg-white p-6 shadow-sm"
            >
              <h3 className="text-xl font-semibold">
                {team.name}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {team.description || "No description"}
              </p>

              <div className="mt-4 space-y-1 text-sm">
                <p>Members: {team._count?.members ?? 0}</p>
                <p>Projects: {team._count?.projects ?? 0}</p>
              </div>

              <div className="mt-5">
                <Link
                  href={`/teams/${team.id}`}
                  className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  View Team
                </Link>
              </div>

              <TeamActions
                teamId={team.id}
                name={team.name}
                description={team.description}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeamsPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold">Teams Management</h1>

      <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">
          Create New Team
        </h2>

        <CreateTeamForm createdById={CREATED_BY_ID} />
      </div>

      <Suspense
        fallback={
          <p className="mt-8 text-slate-500">Loading teams...</p>
        }
      >
        <TeamsContent />
      </Suspense>
    </main>
  );
}
