
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import EditTaskForm from "./edit-task-form";

type Props = {
  taskId: string;
  task: any;
  projects: any[];
  users: any[];
  role: "ADMIN" | "MANAGER" | "EMPLOYEE";
};

export default function EditTaskModal({
  taskId,
  task,
  projects,
  users,
  role,
}: Props) {
  const router = useRouter();

  function closeModal() {
    router.push(`/tasks/${taskId}`);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeModal();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-task-title"
        className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              Task Management
            </p>

            <h2
              id="edit-task-title"
              className="mt-1 text-2xl font-bold text-slate-900"
            >
              Edit Task
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Update task information, assignments and progress.
            </p>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label="Close edit task popup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            ×
          </button>
        </div>

        {/* FORM CONTENT */}
        <div className="max-h-[calc(100vh-180px)] overflow-y-auto p-5 sm:p-7">
          <EditTaskForm
            task={task}
            projects={projects}
            users={users}
            role={role}
          />
        </div>
      </section>
    </div>,
    document.body
  );
}
