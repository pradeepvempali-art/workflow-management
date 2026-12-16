
"use client";

import { useState, type FormEvent } from "react";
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
  const [description, setDescription] = useState(task.description || "");
  const [projectId, setProjectId] = useState(task.projectId);
  const [creatorId, setCreatorId] = useState(task.creatorId);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId || "");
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const updateData = isEmployee
      ? { description, status }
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

  const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  const sectionClass =
    "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* TASK INFORMATION */}
      <section className={sectionClass}>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-600">
            ◈
          </div>
          <div>
            <h2 className="font-bold text-slate-900">
              Task Information
            </h2>
            <p className="text-xs text-slate-500">
              Basic details about this task
            </p>
          </div>
        </div>

        {!isEmployee && (
          <div className="mb-5">
            <label className={labelClass}>Task Title *</label>
            <input
              className={fieldClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
              placeholder="Enter task title"
            />
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className={labelClass + " mb-0"}>
              Description
            </label>
            <span className="text-xs text-slate-400">
              {description.length}/2000
            </span>
          </div>
          <textarea
            className={fieldClass + " min-h-32 resize-y"}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Describe the task and expected outcome..."
          />
        </div>
      </section>

      {!isEmployee && (
        <>
          {/* ASSIGNMENT */}
          <section className={sectionClass}>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-lg text-violet-600">
                ♙
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Assignment
                </h2>
                <p className="text-xs text-slate-500">
                  Project and team member details
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Project *</label>
                <select
                  className={fieldClass}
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
                <label className={labelClass}>Creator *</label>
                <select
                  className={fieldClass}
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

              <div className="sm:col-span-2">
                <label className={labelClass}>Assignee</label>
                <select
                  className={fieldClass}
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.firstName} {user.lastName} — {user.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* SCHEDULING */}
          <section className={sectionClass}>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-600">
                ◷
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Scheduling & Priority
                </h2>
                <p className="text-xs text-slate-500">
                  Set urgency and task timeline
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Priority</label>
                <select
                  className={fieldClass}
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
                <label className={labelClass}>Start Date</label>
                <input
                  type="date"
                  className={fieldClass}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Due Date</label>
                <input
                  type="date"
                  className={fieldClass}
                  value={dueDate}
                  min={startDate || undefined}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          </section>
        </>
      )}

      {/* STATUS */}
      <section className={sectionClass}>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-600">
            ✓
          </div>
          <div>
            <h2 className="font-bold text-slate-900">
              Task Status
            </h2>
            <p className="text-xs text-slate-500">
              Track the current progress of this task
            </p>
          </div>
        </div>

        <label className={labelClass}>Current Status</label>
        <select
          className={fieldClass}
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
      </section>

      {isEmployee && (
        <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
          You can update only the description and status of your assigned task.
        </p>
      )}

      {message && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {message}
        </div>
      )}

      {/* STICKY ACTIONS */}
      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:flex-row sm:justify-end sm:px-7">
        <button
          type="button"
          onClick={() => router.push(`/tasks/${task.id}`)}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Updating Task...
            </>
          ) : (
            <>
              <span>✓</span>
              Update Task
            </>
          )}
        </button>
      </div>
    </form>
  );
}
