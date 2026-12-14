
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type ProjectStatus =
  | "PLANNING"
  | "ACTIVE"
  | "ON_HOLD"
  | "COMPLETED"
  | "ARCHIVED";

type Team = {
  id: string;
  name: string;
};

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  dueDate: string | null;
  teamId: string | null;
};

type EditProjectFormProps = {
  projectId: string;
};

export default function EditProjectForm({
  projectId,
}: EditProjectFormProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNING");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [teamId, setTeamId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProjectAndTeams() {
      try {
        setError("");

        const [projectResponse, teamsResponse] = await Promise.all([
          fetch(`/api/projects/${projectId}`, { cache: "no-store" }),
          fetch("/api/teams", { cache: "no-store" }),
        ]);

        const projectData = await projectResponse.json();
        const teamsData = await teamsResponse.json();

        if (!projectResponse.ok) {
          throw new Error(
            projectData.message || "Failed to load project"
          );
        }

        if (!teamsResponse.ok) {
          throw new Error(
            teamsData.message || "Failed to load teams"
          );
        }

        const project: Project = projectData;

        setName(project.name);
        setDescription(project.description || "");
        setStatus(project.status);
        setStartDate(
          project.startDate
            ? new Date(project.startDate).toISOString().split("T")[0]
            : ""
        );
        setDueDate(
          project.dueDate
            ? new Date(project.dueDate).toISOString().split("T")[0]
            : ""
        );
        setTeamId(project.teamId || "");
        setTeams(teamsData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load project"
        );
      } finally {
        setLoading(false);
      }
    }

    loadProjectAndTeams();
  }, [projectId]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (startDate && dueDate && dueDate < startDate) {
      setError("Due date cannot be earlier than start date");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description: description || null,
          status,
          startDate: startDate || null,
          dueDate: dueDate || null,
          teamId: teamId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update project");
      }

      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading project details...</p>;
  }

  if (error && !name) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">
          Project Name
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={150}
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Enter project name"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={3}
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Enter project description"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Project Status
        </label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          className="w-full rounded-lg border px-3 py-2"
        >
          <option value="PLANNING">Planning</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            min={startDate || undefined}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Assign Team
        </label>
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="w-full rounded-lg border px-3 py-2"
        >
          <option value="">No team assigned</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Updating..." : "Update Project"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/projects")}
          className="rounded-lg border px-5 py-2 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
