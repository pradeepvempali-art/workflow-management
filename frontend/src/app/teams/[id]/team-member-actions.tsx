
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TeamMemberActionsProps = {
  teamId: string;
  userId: string;
  currentRole: "LEAD" | "MEMBER";
};

export default function TeamMemberActions({
  teamId,
  userId,
  currentRole,
}: TeamMemberActionsProps) {
  const router = useRouter();

  const [role, setRole] = useState(currentRole);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function updateRole() {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `/api/teams/${teamId}/members/${userId}`,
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

      setMessage("Role updated successfully!");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function removeMember() {
    const confirmed = window.confirm(
      "Are you sure you want to remove this member from the team?"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `/api/teams/${teamId}/members/${userId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Failed to remove member"
        );
      }

      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <select
        value={role}
        onChange={(event) =>
          setRole(event.target.value as "LEAD" | "MEMBER")
        }
        disabled={loading}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="MEMBER">Member</option>
        <option value="LEAD">Lead</option>
      </select>

      <button
        type="button"
        onClick={updateRole}
        disabled={loading || role === currentRole}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Please wait..." : "Update Role"}
      </button>

      <button
        type="button"
        onClick={removeMember}
        disabled={loading}
        className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
      >
        Remove
      </button>

      {message && (
        <p className="w-full text-sm text-slate-600">
          {message}
        </p>
      )}
    </div>
  );
}
