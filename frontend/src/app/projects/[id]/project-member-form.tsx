
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
};

type ProjectMemberFormProps = {
  projectId: string;
  existingMemberIds: string[];
};

export default function ProjectMemberForm({
  projectId,
  existingMemberIds,
}: ProjectMemberFormProps) {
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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!userId) {
      setError("Please select a user");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/members`,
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
          data.message || "Failed to add project member"
        );
      }

      setSuccess("Project member added successfully!");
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

  return (
    <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">
        Add Project Member
      </h2>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Select User
          </label>

          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            disabled={loadingUsers || users.length === 0}
            className="w-full rounded-lg border px-3 py-2"
          >
            <option value="">
              {loadingUsers
                ? "Loading users..."
                : users.length === 0
                  ? "No available active users"
                  : "Select a user"}
            </option>

            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName} ({user.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Project Role
          </label>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-lg border px-3 py-2"
          >
            <option value="MEMBER">Member</option>
            <option value="MANAGER">Manager</option>
            <option value="OWNER">Owner</option>
          </select>
        </div>

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        {success && (
          <p className="text-sm text-green-600">{success}</p>
        )}

        <button
          type="submit"
          disabled={submitting || loadingUsers || users.length === 0}
          className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Adding..." : "Add Project Member"}
        </button>
      </form>
    </div>
  );
}
