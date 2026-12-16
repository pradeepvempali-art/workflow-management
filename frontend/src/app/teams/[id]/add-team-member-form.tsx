
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
};

type AddTeamMemberFormProps = {
  teamId: string;
  existingMemberIds: string[];
};

export default function AddTeamMemberForm({
  teamId,
  existingMemberIds,
}: AddTeamMemberFormProps) {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        setError("");

        const response = await fetch("/api/users", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load users");
        }

        const availableUsers: User[] = data.filter(
          (user: User) =>
            user.isActive &&
            !existingMemberIds.includes(user.id)
        );

        setUsers(availableUsers);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load users"
        );
      } finally {
        setLoadingUsers(false);
      }
    }

    loadUsers();
  }, [existingMemberIds]);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!userId) {
      setError("Please select an employee before continuing.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `/api/teams/${teamId}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            role,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to add team member"
        );
      }

      setSuccess("Team member added successfully!");
      setUserId("");
      setRole("MEMBER");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* FORM INTRO */}
      <div>
        <p className="text-sm font-medium text-slate-700">
          Select an employee and assign their team role.
        </p>

        <p className="mt-1 text-xs text-slate-400">
          Only active employees who are not already part of this team are shown.
        </p>
      </div>

      {/* FORM FIELDS */}
<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* SELECT EMPLOYEE */}
        <div>
          <label
            htmlFor="team-member-user"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Select Employee
            <span className="ml-1 text-rose-500">*</span>
          </label>

          <select
            id="team-member-user"
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              setError("");
              setSuccess("");
            }}
            disabled={loadingUsers || users.length === 0}
            className={inputClass}
            required
          >
            <option value="">
              {loadingUsers
                ? "Loading employees..."
                : users.length === 0
                  ? "No available active employees"
                  : "Choose an employee"}
            </option>

            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName} — {user.email}
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs text-slate-400">
            {loadingUsers
              ? "Fetching available employees..."
              : `${users.length} available employee${users.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {/* SELECT ROLE */}
        <div>
          <label
            htmlFor="team-member-role"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Team Role
            <span className="ml-1 text-rose-500">*</span>
          </label>

          <select
            id="team-member-role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setError("");
              setSuccess("");
            }}
            className={inputClass}
          >
            <option value="MEMBER">Member</option>
            <option value="LEAD">Team Lead</option>
          </select>

          <p className="mt-2 text-xs text-slate-400">
            Choose the employee's responsibility within this team.
          </p>
        </div>
      </div>

      {/* ROLE INFORMATION */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <span className="font-bold">i</span>
          </div>

          <div>
            <p className="text-sm font-bold text-blue-900">
              {role === "LEAD" ? "Team Lead" : "Team Member"}
            </p>

            <p className="mt-1 text-xs leading-5 text-blue-700">
              {role === "LEAD"
                ? "This employee will be assigned the Lead role within this team."
                : "This employee will be added as a regular member of this team."}
            </p>
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        >
          <span className="font-bold text-rose-600">!</span>

          <p className="text-sm font-medium text-rose-700">
            {error}
          </p>
        </div>
      )}

      {/* SUCCESS MESSAGE */}
      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
        >
          <span className="font-bold text-emerald-600">✓</span>

          <p className="text-sm font-medium text-emerald-700">
            {success}
          </p>
        </div>
      )}

      {/* FORM FOOTER */}
      <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-400">
          Fields marked with * are required.
        </p>

        <button
          type="submit"
          disabled={submitting || loadingUsers || users.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Adding Member...
            </>
          ) : (
            <>
              <span className="text-lg">+</span>
              Add Team Member
            </>
          )}
        </button>
      </div>
    </form>
  );
}
