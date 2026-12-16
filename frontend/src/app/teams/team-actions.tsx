
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";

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

  function closeModal() {
    if (loading) return;

    setEditing(false);
    setMessage("");
    setTeamName(name);
    setTeamDescription(description || "");
  }

  useEffect(() => {
    if (!editing) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setEditing(false);
        setMessage("");
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [editing]);

  async function updateTeam(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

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

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "Failed to update team");
      }

      setEditing(false);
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

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <>
      {/* TEAM ACTION BUTTONS */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setTeamName(name);
            setTeamDescription(description || "");
            setMessage("");
            setEditing(true);
          }}
          disabled={loading}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={deleteTeam}
          disabled={loading}
          className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? "Deleting..." : "Delete"}
        </button>
      </div>

      {message && !editing && (
        <p className="mt-2 text-sm text-red-600">{message}</p>
      )}

      {/* EDIT TEAM MODAL - RENDERED DIRECTLY UNDER BODY */}
      {editing &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-team-title"
              className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              {/* MODAL HEADER */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white px-6 py-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                    Team management
                  </p>

                  <h2
                    id="edit-team-title"
                    className="mt-1 text-2xl font-bold text-slate-900"
                  >
                    Edit Team
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Update your team information.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  aria-label="Close edit team popup"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {/* MODAL BODY */}
              <form
                onSubmit={updateTeam}
                className="space-y-5 p-6"
              >
                <div>
                  <label
                    htmlFor="team-name"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Team Name *
                  </label>

                  <input
                    id="team-name"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    maxLength={100}
                    placeholder="Enter team name"
                    className={inputClass}
                    disabled={loading}
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label
                    htmlFor="team-description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Description
                  </label>

                  <textarea
                    id="team-description"
                    value={teamDescription}
                    onChange={(e) =>
                      setTeamDescription(e.target.value)
                    }
                    maxLength={500}
                    placeholder="Describe the purpose of this team..."
                    rows={4}
                    className={`${inputClass} resize-y`}
                    disabled={loading}
                  />

                  <p className="mt-1 text-right text-xs text-slate-400">
                    {teamDescription.length}/500 characters
                  </p>
                </div>

                {message && (
                  <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {message}
                  </div>
                )}

                {/* MODAL FOOTER */}
                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={loading || !teamName.trim()}
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )}
    </>
  );
}
