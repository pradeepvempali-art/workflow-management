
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

export default function SubtasksSection({
  taskId,
  userRole,
  userId,
}: Props) {
  const isManager = ["ADMIN", "MANAGER"].includes(userRole);
  const isEmployee = userRole === "EMPLOYEE";

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [loading, setLoading] = useState(true);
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

      const response = await fetch(
        `/api/tasks/${taskId}/subtasks`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load subtasks");
      }

      setSubtasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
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

    // Employees can only update description and status.
    // On creation, the backend assigns the subtask to the employee.
    const payload = isEmployee && editingId
      ? {
          description,
          status,
        }
      : isEmployee
      ? {
          title,
          description: description || undefined,
          status,
          priority: "MEDIUM",
        }
      : {
          title,
          description: description || undefined,
          status,
          priority,
          assigneeId: assigneeId || null,
          startDate: startDate
            ? new Date(`${startDate}T00:00:00`).toISOString()
            : null,
          dueDate: dueDate
            ? new Date(`${dueDate}T00:00:00`).toISOString()
            : null,
        };

    try {
      const url = editingId
        ? `/api/tasks/${taskId}/subtasks/${editingId}`
        : `/api/tasks/${taskId}/subtasks`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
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
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  }

  async function handleDelete(subtaskId: string) {
    if (!isManager) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this subtask?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(
        `/api/tasks/${taskId}/subtasks/${subtaskId}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete subtask");
      }

      await loadSubtasks();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  }

  return (
    <section className="mt-8 border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Subtasks</h2>
          <p className="mt-1 text-sm text-slate-500">
            {subtasks.length} subtask(s)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Create Subtask
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4 rounded-lg border bg-slate-50 p-5"
        >
          <h3 className="font-semibold">
            {editingId ? "Edit Subtask" : "Create Subtask"}
          </h3>

          {(!isEmployee || !editingId) && (
            <div>
              <label className="mb-1 block text-sm font-medium">
                Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2"
                placeholder="Enter subtask title"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border bg-white px-3 py-2"
              rows={3}
              placeholder="Enter description"
            />
          </div>

          <div className={isManager ? "grid gap-4 sm:grid-cols-2" : ""}>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            {isManager && (
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border bg-white px-3 py-2"
                >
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
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Assignee ID
                </label>
                <input
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full rounded-lg border bg-white px-3 py-2"
                  placeholder="Enter user ID (optional)"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    min={startDate || undefined}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border bg-white px-3 py-2"
                  />
                </div>
              </div>
            </>
          )}

          {isEmployee && !editingId && (
            <p className="text-sm text-slate-500">
              This subtask will be assigned to you automatically.
            </p>
          )}

          {isEmployee && editingId && (
            <p className="text-sm text-slate-500">
              You can update only the description and status of your assigned subtask.
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {editingId ? "Update Subtask" : "Create Subtask"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">
          Loading subtasks...
        </p>
      ) : subtasks.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
          No subtasks available. Create your first subtask.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {subtasks.map((subtask) => {
            const canEdit =
              isManager ||
              (isEmployee && subtask.assigneeId === userId);

            return (
              <div
                key={subtask.id}
                className="rounded-lg border bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{subtask.title}</h3>

                    {subtask.description && (
                      <p className="mt-1 text-sm text-slate-600">
                        {subtask.description}
                      </p>
                    )}

                    <p className="mt-2 text-sm text-slate-500">
                      Status: {subtask.status.replace("_", " ")}
                      {isManager && ` | Priority: ${subtask.priority}`}
                    </p>

                    {isManager && (
                      <>
                        <p className="mt-1 text-sm text-slate-500">
                          Assignee:{" "}
                          {subtask.assignee
                            ? `${subtask.assignee.firstName} ${subtask.assignee.lastName}`
                            : "Unassigned"}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          Due Date:{" "}
                          {subtask.dueDate
                            ? new Date(subtask.dueDate).toLocaleDateString()
                            : "Not set"}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleEdit(subtask)}
                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
                      >
                        Edit
                      </button>
                    )}

                    {isManager && (
                      <button
                        type="button"
                        onClick={() => handleDelete(subtask.id)}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
