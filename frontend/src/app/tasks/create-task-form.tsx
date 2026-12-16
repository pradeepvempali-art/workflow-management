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

const fieldClass =
  "mt-2 w-full min-h-[52px] rounded-2xl !border !border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:!border-blue-300 hover:bg-white focus:!border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "block text-sm font-semibold tracking-wide text-slate-700";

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
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );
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
            : "Unable to load projects and users.",
        );
        setMessageType("error");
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
      setMessageType("error");
      return;
    }

    if (startDate && dueDate && dueDate < startDate) {
      setMessage("Due date cannot be earlier than the start date.");
      setMessageType("error");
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
            : data.message || "Failed to create task",
        );
      }

      setMessage("Task created successfully!");
      setMessageType("success");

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
        error instanceof Error ? error.message : "Something went wrong",
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {/* BASIC INFORMATION */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-600">
            1
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Basic Information
            </h3>
            <p className="text-xs text-slate-500">
              Enter the task title and a short description.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className={labelClass}>
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
              placeholder="e.g. Implement user authentication"
            />
            <p className="mt-1.5 text-right text-xs text-slate-400">
              {title.length}/200 characters
            </p>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${fieldClass} min-h-[120px] resize-y`}
              rows={4}
              placeholder="Describe the task, expected outcome and important details..."
            />
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* ASSIGNMENT DETAILS */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-lg font-bold text-violet-600">
            2
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Project & Assignment
            </h3>
            <p className="text-xs text-slate-500">
              Choose the project and people responsible for the task.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>
              Project <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={optionsLoading}
              className={fieldClass}
            >
              <option value="">
                {optionsLoading ? "Loading projects..." : "Select a project"}
              </option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Creator <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={creatorId}
              onChange={(e) => setCreatorId(e.target.value)}
              disabled={optionsLoading}
              className={fieldClass}
            >
              <option value="">
                {optionsLoading ? "Loading users..." : "Select creator"}
              </option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>Assign To</label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              disabled={optionsLoading}
              className={fieldClass}
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName} ({user.email})
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-400">
              You can leave this unassigned and assign it later.
            </p>
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* STATUS AND PRIORITY */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-lg font-bold text-amber-600">
            3
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Status & Priority
            </h3>
            <p className="text-xs text-slate-500">
              Set the current progress and importance of this task.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Task Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={fieldClass}
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Priority Level</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className={fieldClass}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* SCHEDULE */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-600">
            4
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Task Schedule</h3>
            <p className="text-xs text-slate-500">
              Define when the task starts and when it should be completed.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Due Date</label>
            <input
              type="date"
              value={dueDate}
              min={startDate || undefined}
              onChange={(e) => setDueDate(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>
      </section>

      {/* FEEDBACK */}
      {message && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {message}
        </div>
      )}

      {/* SUBMIT */}
      <div className="flex flex-col-reverse justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-400">
          Fields marked with <span className="text-rose-500">*</span> are
          required.
        </p>

        <button
          type="submit"
          disabled={loading || optionsLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating Task...
            </>
          ) : (
            <>
              <span className="text-lg">+</span>
              Create Task
            </>
          )}
        </button>
      </div>
    </form>
  );
}
