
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
  const [isOpen, setIsOpen] = useState(false);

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

  function closeModal() {
    if (submitting) return;

    setIsOpen(false);
    setError("");
    setUserId("");
    setRole("MEMBER");
  }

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
      setIsOpen(false);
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
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

  return (
    <div className="mt-8">

      {/* SUCCESS MESSAGE */}
      {success && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          ✓ {success}
        </div>
      )}

      {/* OPEN POPUP BUTTON */}
      <button
        type="button"
        onClick={() => {
          setError("");
          setSuccess("");
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
      >
        <span className="text-xl">+</span>
        Add Team Member
      </button>

      {/* MODAL */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-team-member-title"
            className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-5">
              <div>
                <h2
                  id="add-team-member-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Add Team Member
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Add an employee to your team.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close popup"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {/* MODAL FORM */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              <p className="text-sm text-slate-500">
                Select an active employee and assign their responsibility.
              </p>

              {/* SELECT EMPLOYEE */}
              <div>
                <label
                  htmlFor="team-member-user"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Select Employee <span className="text-rose-500">*</span>
                </label>

                <select
                  id="team-member-user"
                  value={userId}
                  onChange={(e) => {
                    setUserId(e.target.value);
                    setError("");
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
                    ? "Fetching employees..."
                    : `${users.length} available employee${users.length === 1 ? "" : "s"}`}
                </p>
              </div>

              {/* SELECT ROLE */}
              <div>
                <label
                  htmlFor="team-member-role"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Team Role <span className="text-rose-500">*</span>
                </label>

                <select
                  id="team-member-role"
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    setError("");
                  }}
                  className={inputClass}
                >
                  <option value="MEMBER">Member</option>
                  <option value="LEAD">Team Lead</option>
                </select>
              </div>

              {/* ROLE INFORMATION */}
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm font-bold text-blue-900">
                  {role === "LEAD" ? "Team Lead" : "Team Member"}
                </p>

                <p className="mt-1 text-xs leading-5 text-blue-700">
                  {role === "LEAD"
                    ? "This employee will be assigned the Lead role within this team."
                    : "This employee will be added as a regular member of this team."}
                </p>
              </div>

              {/* ERROR */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              {/* BUTTONS */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || loadingUsers || users.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Adding...
                    </>
                  ) : (
                    "+ Add Team Member"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
