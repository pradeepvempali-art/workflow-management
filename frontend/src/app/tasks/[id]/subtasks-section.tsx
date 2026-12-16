"use client";

import { useEffect, useState } from "react";

type Subtask = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  startDate: string | null;
  dueDate: string | null;
  assigneeId: string | null;
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
};

type Props = {
  taskId: string;
  userRole: string;
  userId: string;
};

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

function statusClasses(status: string) {
  switch (status) {
    case "DONE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "IN_REVIEW":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function priorityClasses(priority: string) {
  switch (priority) {
    case "URGENT":
      return "bg-red-50 text-red-700 ring-red-200";
    case "HIGH":
      return "bg-orange-50 text-orange-700 ring-orange-200";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

export default function SubtasksSection({ taskId, userRole, userId }: Props) {
  const isManager = ["ADMIN", "MANAGER"].includes(userRole);
  const isEmployee = userRole === "EMPLOYEE";

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("TODO");
  const [priority, setPriority] = useState("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function loadSubtasks() {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`/api/tasks/${taskId}/subtasks`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to load subtasks");
      setSubtasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubtasks();
  }, [taskId]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setStatus("TODO");
    setPriority("MEDIUM");
    setAssigneeId("");
    setStartDate("");
    setDueDate("");
    setEditingId(null);
    setShowForm(false);
    setError("");
  }

  function handleEdit(subtask: Subtask) {
    setTitle(subtask.title);
    setDescription(subtask.description || "");
    setStatus(subtask.status);
    setPriority(subtask.priority);
    setAssigneeId(subtask.assigneeId || "");
    setStartDate(subtask.startDate?.slice(0, 10) || "");
    setDueDate(subtask.dueDate?.slice(0, 10) || "");
    setEditingId(subtask.id);
    setShowForm(true);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!isEmployee && startDate && dueDate && dueDate < startDate) {
      setError("Due date cannot be earlier than start date.");
      return;
    }

    const payload = isEmployee && editingId
      ? { description, status }
      : isEmployee
        ? { title, description: description || undefined, status, priority: "MEDIUM" }
        : {
            title,
            description: description || undefined,
            status,
            priority,
            assigneeId: assigneeId || null,
            startDate: startDate ? new Date(`${startDate}T00:00:00`).toISOString() : null,
            dueDate: dueDate ? new Date(`${dueDate}T00:00:00`).toISOString() : null,
          };

    try {
      setSaving(true);
      const url = editingId
        ? `/api/tasks/${taskId}/subtasks/${editingId}`
        : `/api/tasks/${taskId}/subtasks`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(", ")
            : result.message || "Failed to save subtask"
        );
      }

      resetForm();
      await loadSubtasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(subtaskId: string) {
    if (!isManager) return;
    if (!window.confirm("Are you sure you want to delete this subtask?")) return;

    try {
      setError("");
      const response = await fetch(`/api/tasks/${taskId}/subtasks/${subtaskId}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Failed to delete subtask");
      await loadSubtasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <section className="mt-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Subtasks</h3>
          <p className="mt-1 text-sm text-slate-500">
            Break this task into smaller, manageable activities.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {subtasks.length} {subtasks.length === 1 ? "subtask" : "subtasks"}
          </span>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
          >
            <span className="text-lg leading-none">+</span>
            Create subtask
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-5 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-900">{editingId ? "Edit subtask" : "Create a subtask"}</h4>
              <p className="mt-1 text-sm text-slate-500">Add the details and save your changes.</p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800"
            >
              ✕ Close
            </button>
          </div>

          {(!isEmployee || !editingId) && (
            <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-700">Title <span className="text-red-500">*</span></label>
              <input
                required
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={fieldClass}
                placeholder="e.g. Create task API endpoint"
              />
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-semibold text-slate-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${fieldClass} resize-y`}
              rows={3}
              placeholder="Add a short description..."
            />
          </div>

          <div className={`grid gap-4 ${isManager ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
            <div>
              <label className="block text-sm font-semibold text-slate-700">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className={fieldClass}>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            {isManager && (
              <div>
                <label className="block text-sm font-semibold text-slate-700">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className={fieldClass}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            )}
          </div>

          {isManager && (
            <>
              <div className="mt-4">
                <label className="block text-sm font-semibold text-slate-700">Assignee ID <span className="font-normal text-slate-400">(optional)</span></label>
                <input
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className={fieldClass}
                  placeholder="Enter user ID"
                />
                <p className="mt-1.5 text-xs text-slate-500">Enter the user ID to assign this subtask. Leave blank if unassigned.</p>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Start date</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={fieldClass} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Due date</label>
                  <input type="date" value={dueDate} min={startDate || undefined} onChange={(e) => setDueDate(e.target.value)} className={fieldClass} />
                </div>
              </div>
            </>
          )}

          {isEmployee && (
            <p className="mt-4 rounded-xl border border-blue-100 bg-white px-4 py-3 text-xs text-slate-600">
              {editingId
                ? "You can update only the description and status of your assigned subtask."
                : "This subtask will be assigned to you automatically."}
            </p>
          )}

          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-blue-100 pt-4">
            <button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? "Saving..." : editingId ? "Save changes" : "Create subtask"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading subtasks...
        </div>
      ) : subtasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-violet-50 text-xl">☑</div>
          <p className="mt-3 text-sm font-semibold text-slate-700">No subtasks yet</p>
          <p className="mt-1 text-sm text-slate-500">Create subtasks to break this work into smaller steps.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {subtasks.map((subtask) => {
            const canEdit = isManager || (isEmployee && subtask.assigneeId === userId);
            return (
              <article key={subtask.id} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-slate-900">{subtask.title}</h4>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${statusClasses(subtask.status)}`}>
                        {subtask.status.replaceAll("_", " ")}
                      </span>
                      {isManager && (
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${priorityClasses(subtask.priority)}`}>
                          {subtask.priority}
                        </span>
                      )}
                    </div>

                    {subtask.description && (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{subtask.description}</p>
                    )}

                    {isManager && (
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                        <span>Assignee: <strong className="font-medium text-slate-700">{subtask.assignee ? `${subtask.assignee.firstName} ${subtask.assignee.lastName}` : "Unassigned"}</strong></span>
                        <span>Due: <strong className="font-medium text-slate-700">{subtask.dueDate ? new Date(subtask.dueDate).toLocaleDateString("en-IN") : "Not set"}</strong></span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    {canEdit && (
                      <button type="button" onClick={() => handleEdit(subtask)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                        Edit
                      </button>
                    )}
                    {isManager && (
                      <button type="button" onClick={() => handleDelete(subtask.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
