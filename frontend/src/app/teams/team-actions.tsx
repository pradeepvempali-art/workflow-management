
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TeamActionsProps = {
  teamId: string;
  name: string;
  description: string | null;
};

export default function TeamActions({
  teamId,
  name,
  description,
}: TeamActionsProps) {
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [teamName, setTeamName] = useState(name);
  const [teamDescription, setTeamDescription] = useState(
    description || ""
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function updateTeam() {
    if (!teamName.trim()) {
      setMessage("Team name is required.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`/api/teams/${teamId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: teamName.trim(),
          description: teamDescription.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update team");
      }

      setEditing(false);
      setMessage("Team updated successfully!");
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

  function cancelEdit() {
    setTeamName(name);
    setTeamDescription(description || "");
    setEditing(false);
    setMessage("");
  }

  async function deleteTeam() {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${name}"?`
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`/api/teams/${teamId}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "Failed to delete team");
      }

      router.push("/teams");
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

  if (editing) {
    return (
      <div className="mt-5 space-y-3">
        <input
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          maxLength={100}
          placeholder="Team name"
          className="w-full rounded-lg border px-3 py-2"
          disabled={loading}
        />

        <textarea
          value={teamDescription}
          onChange={(e) => setTeamDescription(e.target.value)}
          maxLength={500}
          placeholder="Team description"
          rows={3}
          className="w-full rounded-lg border px-3 py-2"
          disabled={loading}
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={updateTeam}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save"}
          </button>

          <button
            type="button"
            onClick={cancelEdit}
            disabled={loading}
            className="rounded-lg border px-4 py-2"
          >
            Cancel
          </button>
        </div>

        {message && (
          <p className="text-sm text-red-600">{message}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => {
          setMessage("");
          setEditing(true);
        }}
        disabled={loading}
        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >
        Edit
      </button>

      <button
        type="button"
        onClick={deleteTeam}
        disabled={loading}
        className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
      >
        {loading ? "Deleting..." : "Delete"}
      </button>

      {message && (
        <p className="w-full text-sm text-red-600">{message}</p>
      )}
    </div>
  );
}
