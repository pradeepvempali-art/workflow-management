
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

async function TeamDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const team = await getTeam(id);

  const existingMemberIds = team.members.map(
    (member) => member.user.id
  );

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link
        href="/teams"
        className="text-blue-600 hover:underline"
      >
        ← Back to Teams
      </Link>

      <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{team.name}</h1>

        <p className="mt-2 text-slate-500">
          {team.description || "No description"}
        </p>

        <p className="mt-5 text-sm">
          Total Members: {team.members.length}
        </p>
      </div>

      <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Team Members</h2>

        {team.members.length === 0 ? (
          <p className="mt-4 text-slate-500">
            No members added to this team yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {team.members.map((member) => (
              <div
                key={member.id}
                className="flex flex-col justify-between gap-4 rounded-lg border p-4 md:flex-row md:items-center"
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

                  <TeamMemberActions
                    teamId={team.id}
                    userId={member.user.id}
                    currentRole={member.role}
                  />
                </div>

                <div className="text-sm">
                  <p>
                    Team Role: <strong>{member.role}</strong>
                  </p>

                  <p className="text-slate-500">
                    User Role: {member.user.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddTeamMemberForm
        teamId={team.id}
        existingMemberIds={existingMemberIds}
      />
    </main>
  );
}

export default function TeamDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="p-8 text-slate-500">
          Loading team details...
        </p>
      }
    >
      <TeamDetailsContent params={params} />
    </Suspense>
  );
}
