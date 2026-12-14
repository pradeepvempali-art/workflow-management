
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type ActivityLog = {
  id: string;
  action: string;
  details: string | null;
  projectId: string;
  taskId: string | null;
  actorId: string;
  createdAt: string;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
  task: {
    id: string;
    title: string;
  } | null;
};

export default function ActivityLogs({
  projectId,
}: {
  projectId: string;
}) {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchActivityLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/activity-logs/project/${projectId}`,
        { cache: "no-store" }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Failed to fetch activity logs"
        );
      }

      setActivities(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchActivityLogs();
  }, [fetchActivityLogs]);

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      const isSubtask = activity.action.startsWith("SUBTASK_");

      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "TASKS" && !isSubtask) ||
        (typeFilter === "SUBTASKS" && isSubtask);

      const action = activity.action
        .replace("SUBTASK_", "")
        .replace("TASK_", "");

      const matchesAction =
        actionFilter === "ALL" ||
        (actionFilter === "CREATED" && action === "CREATED") ||
        (actionFilter === "UPDATED" && action === "UPDATED") ||
        (actionFilter === "DELETED" && action === "DELETED") ||
        (actionFilter === "STATUS_CHANGED" && action === "STATUS_CHANGED");

      return matchesType && matchesAction;
    });
  }, [activities, typeFilter, actionFilter]);

  const totalPages = Math.ceil(
    filteredActivities.length / itemsPerPage
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedActivities = filteredActivities.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [typeFilter, actionFilter]);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startItem =
    filteredActivities.length === 0 ? 0 : startIndex + 1;

  const endItem = Math.min(
    startIndex + itemsPerPage,
    filteredActivities.length
  );

  return (
    <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Activity History</h2>

        <button
          onClick={fetchActivityLogs}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh Activities"}
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Activity Type
          </label>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="ALL">All Activities</option>
            <option value="TASKS">Tasks</option>
            <option value="SUBTASKS">Subtasks</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Action
          </label>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATED">Created</option>
            <option value="UPDATED">Updated</option>
            <option value="DELETED">Deleted</option>
            <option value="STATUS_CHANGED">Status Changed</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        Showing {startItem}-{endItem} of {filteredActivities.length} filtered
        activities ({activities.length} total)
      </p>

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}

      {loading && activities.length === 0 ? (
        <p className="mt-4 text-slate-500">Loading activities...</p>
      ) : filteredActivities.length === 0 ? (
        <p className="mt-4 text-slate-500">
          No activities found for the selected filters.
        </p>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            {paginatedActivities.map((activity) => (
              <div key={activity.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    {activity.action.replaceAll("_", " ")}
                  </span>

                  <span className="text-xs text-slate-500">
                    {new Date(activity.createdAt).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </span>
                </div>

                <p className="mt-3 font-medium text-slate-800">
                  {activity.details || activity.action}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  By: {activity.actor.firstName} {activity.actor.lastName}
                </p>

                {activity.task && (
                  <p className="mt-1 text-sm text-slate-500">
                    Task: {activity.task.title}
                  </p>
                )}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
              <button
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Previous
              </button>

              <span className="text-sm text-slate-600">
                Page <strong>{currentPage}</strong> of{" "}
                <strong>{totalPages}</strong>
              </span>

              <button
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
                className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
