
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ProjectRole = "OWNER" | "MANAGER" | "MEMBER";

type ProjectMemberActionsProps = {
  projectId: string;
  userId: string;
  currentRole: ProjectRole;
};

export default function ProjectMemberActions({
  projectId,
  userId,
  currentRole,
}: ProjectMemberActionsProps) {
  const router = useRouter();

  const [role, setRole] = useState<ProjectRole>(currentRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleUpdateRole() {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/members/${userId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ role }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update role");
      }

      setSuccess("Role updated successfully!");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveMember() {
    const confirmed = window.confirm(
      "Are you sure you want to remove this project member?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/members/${userId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to remove member");
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as ProjectRole)}
        disabled={loading}
        className="rounded-lg border px-3 py-2 text-sm"
      >
        <option value="OWNER">Owner</option>
        <option value="MANAGER">Manager</option>
        <option value="MEMBER">Member</option>
      </select>

      <button
        type="button"
        onClick={handleUpdateRole}
        disabled={loading || role === currentRole}
        className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Processing..." : "Update Role"}
      </button>

      <button
        type="button"
        onClick={handleRemoveMember}
        disabled={loading}
        className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
      >
        {loading ? "Processing..." : "Remove"}
      </button>

      {error && (
        <p className="w-full text-sm text-red-600">{error}</p>
      )}

      {success && (
        <p className="w-full text-sm text-green-600">{success}</p>
      )}
    </div>
  );
}
