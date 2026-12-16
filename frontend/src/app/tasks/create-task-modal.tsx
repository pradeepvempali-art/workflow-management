
"use client";

import { useEffect, useState } from "react";
import CreateTaskForm from "./create-task-form";

export default function CreateTaskModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <>
      {/* Floating Add Task Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Create new task"
        title="Create New Task"
        className="fixed bottom-8 right-8 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-4xl font-light text-white shadow-xl shadow-blue-900/30 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-700 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        +
      </button>

      {/* Create Task Popup */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-task-title"
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-7 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                  Workspace Administration
                </p>

                <h2
                  id="create-task-title"
                  className="mt-1 text-2xl font-extrabold text-slate-900"
                >
                  Create New Task
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Create a task, assign responsibility and set deadlines.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close popup"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-500 transition hover:bg-red-50 hover:text-red-600"
              >
                ×
              </button>
            </div>

            {/* Form */}
            <div className="overflow-y-auto p-6 sm:p-8">
              <CreateTaskForm
                onSuccess={() => setIsOpen(false)}
                onCancel={() => setIsOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
