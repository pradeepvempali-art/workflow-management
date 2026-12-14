
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";


type Team = {
  id: string;
  name: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const labelClass =
  "block text-sm font-semibold text-slate-700";

export default function CreateProjectForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("PLANNING");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [teamId, setTeamId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadTeams() {
      try {
        const response = await fetch("/api/teams", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load teams");
        }

        setTeams(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load teams"
        );
      } finally {
        setLoadingTeams(false);
      }
    }

    loadTeams();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Please enter a project name");
      return;
    }

    if (startDate && dueDate && dueDate < startDate) {
      setError("Due date cannot be earlier than start date");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          status,
          startDate: startDate || undefined,
          dueDate: dueDate || undefined,
          teamId: teamId || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create project");
      }

      setName("");
      setDescription("");
      setStatus("PLANNING");
      setStartDate("");
      setDueDate("");
      setTeamId("");
      setSuccess("Project created successfully!");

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
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* BASIC DETAILS */}
      <div>
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            Basic information
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Enter the project name and a short description.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <div>
            <label htmlFor="project-name" className={labelClass}>
              Project Name <span className="text-red-500">*</span>
            </label>
            <input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={150}
              className={inputClass}
              placeholder="e.g. Website Development"
            />
            <p className="mt-1.5 text-right text-[11px] text-slate-400">
              {name.length}/150 characters
            </p>
          </div>

          <div>
            <label htmlFor="project-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="project-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={4}
              className={`${inputClass} resize-y`}
              placeholder="Describe the project goals, scope and expected outcomes..."
            />
            <p className="mt-1.5 text-right text-[11px] text-slate-400">
              {description.length}/1000 characters
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* PROJECT CONFIGURATION */}
      <div>
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            Project configuration
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Set the current status and project timeline.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="project-status" className={labelClass}>
              Project Status
            </label>
            <select
              id="project-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputClass}
            >
              <option value="PLANNING">Planning</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="project-team" className={labelClass}>
              Assign Team
            </label>
            <select
              id="project-team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className={inputClass}
              disabled={loadingTeams}
            >
              <option value="">
                {loadingTeams ? "Loading teams..." : "No team assigned"}
              </option>

              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Team assignment is optional.
            </p>
          </div>

          <div>
            <label htmlFor="project-start-date" className={labelClass}>
              Start Date
            </label>
            <input
              id="project-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-due-date" className={labelClass}>
              Due Date
            </label>
            <input
              id="project-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={startDate || undefined}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* FEEDBACK */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span className="font-bold">!</span>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <span className="font-bold">✓</span>
          <p>{success}</p>
        </div>
      )}

      {/* ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
        <p className="text-xs text-slate-400">
          Fields marked with * are required.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-w-[170px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Creating Project...
            </>
          ) : (
            <>
              <span className="text-lg leading-none">+</span>
              Create Project
            </>
          )}
        </button>
      </div>
    </form>
  );
}
