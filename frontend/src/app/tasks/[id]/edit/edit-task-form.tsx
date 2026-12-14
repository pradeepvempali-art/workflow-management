
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  projectId: string;
  creatorId: string;
  assigneeId: string | null;
  startDate: string | null;
  dueDate: string | null;
};

type Project = {
  id: string;
  name: string;
};

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

export default function EditTaskForm({
  task,
  projects,
  users,
  role,
}: {
  task: Task;
  projects: Project[];
  users: User[];
  role: UserRole;
}) {
  const router = useRouter();
  const isEmployee = role === "EMPLOYEE";

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(
    task.description || ""
  );
  const [projectId, setProjectId] = useState(task.projectId);
  const [creatorId, setCreatorId] = useState(task.creatorId);
  const [assigneeId, setAssigneeId] = useState(
    task.assigneeId || ""
  );
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);

  const [startDate, setStartDate] = useState(
    task.startDate ? task.startDate.slice(0, 10) : ""
  );

  const [dueDate, setDueDate] = useState(
    task.dueDate ? task.dueDate.slice(0, 10) : ""
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const updateData = isEmployee
      ? {
          description,
          status,
        }
      : {
          title,
          description,
          projectId,
          creatorId,
          assigneeId: assigneeId || null,
          status,
          priority,
          startDate: startDate || null,
          dueDate: dueDate || null,
        };

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || "Failed to update task"
        );
      }

      router.push(`/tasks/${task.id}`);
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
    "w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!isEmployee && (
        <div>
          <label className="mb-2 block font-medium">
            Task Title *
          </label>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
          />
        </div>
      )}

      <div>
        <label className="mb-2 block font-medium">
          Description
        </label>
        <textarea
          className={inputClass}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
        />
      </div>

      {!isEmployee && (
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block font-medium">
              Project *
            </label>
            <select
              className={inputClass}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              required
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Creator *
            </label>
            <select
              className={inputClass}
              value={creatorId}
              onChange={(e) => setCreatorId(e.target.value)}
              required
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Assignee
            </label>
            <select
              className={inputClass}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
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
            <label className="mb-2 block font-medium">
              Priority
            </label>
            <select
              className={inputClass}
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as Task["priority"])
              }
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Start Date
            </label>
            <input
              type="date"
              className={inputClass}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Due Date
            </label>
            <input
              type="date"
              className={inputClass}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
      )}

      <div>
        <label className="mb-2 block font-medium">
          Status
        </label>
        <select
          className={inputClass}
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as Task["status"])
          }
        >
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="DONE">Done</option>
        </select>
      </div>

      {isEmployee && (
        <p className="text-sm text-slate-500">
          You can update only the description and status of your assigned task.
        </p>
      )}

      {message && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {message}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Task"}
        </button>

        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border px-5 py-3 font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
