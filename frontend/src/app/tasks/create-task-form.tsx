
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Project = {
  id: string;
  name: string;
};

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive?: boolean;
};

export default function CreateTaskForm() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [creatorId, setCreatorId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [status, setStatus] = useState("TODO");
  const [priority, setPriority] = useState("MEDIUM");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);

  useEffect(() => {
    async function loadOptions() {
      try {
        setMessage("");

        const [projectResponse, userResponse] = await Promise.all([
          fetch("/api/projects", { cache: "no-store" }),
          fetch("/api/users", { cache: "no-store" }),
        ]);

        if (!projectResponse.ok || !userResponse.ok) {
          throw new Error("Failed to load projects or users");
        }

        const projectData: Project[] = await projectResponse.json();
        const userData: User[] = await userResponse.json();

        setProjects(projectData);
        setUsers(userData.filter((user) => user.isActive !== false));
      } catch (error) {
        console.error("Load task form options error:", error);
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to load projects and users."
        );
      } finally {
        setOptionsLoading(false);
      }
    }

    loadOptions();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!projectId || !creatorId) {
      setMessage("Please select a project and creator.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description: description || undefined,
          projectId,
          creatorId,
          assigneeId: assigneeId || undefined,
          status,
          priority,
          startDate: startDate
            ? new Date(`${startDate}T00:00:00`).toISOString()
            : undefined,
          dueDate: dueDate
            ? new Date(`${dueDate}T00:00:00`).toISOString()
            : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Failed to create task"
        );
      }

      setMessage("Task created successfully!");

      setTitle("");
      setDescription("");
      setProjectId("");
      setCreatorId("");
      setAssigneeId("");
      setStatus("TODO");
      setPriority("MEDIUM");
      setStartDate("");
      setDueDate("");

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
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium">
          Task Title *
        </label>
        <input
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border p-3"
          placeholder="Enter task title"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border p-3"
          rows={3}
          placeholder="Enter task description"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Project *
          </label>
          <select
            required
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            disabled={optionsLoading}
            className="w-full rounded-lg border p-3"
          >
            <option value="">
              {optionsLoading ? "Loading projects..." : "Select Project"}
            </option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Creator *
          </label>
          <select
            required
            value={creatorId}
            onChange={(e) => setCreatorId(e.target.value)}
            disabled={optionsLoading}
            className="w-full rounded-lg border p-3"
          >
            <option value="">
              {optionsLoading ? "Loading users..." : "Select Creator"}
            </option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Assignee
          </label>
          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            disabled={optionsLoading}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Done</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            min={startDate || undefined}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-lg border p-3"
          />
        </div>
      </div>

      {message && (
        <p className="text-sm font-medium text-blue-600">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || optionsLoading}
        className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Creating..." : "Create Task"}
      </button>
    </form>
  );
}
