"use client";

import { useState } from "react";
import CreateUserForm from "./create-user-form";

export default function CreateUserModal() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Create new user"
        title="Create new user"
        className="fixed bottom-8 right-8 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-4xl font-light text-white shadow-xl shadow-teal-900/25 transition hover:-translate-y-1 hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200"
      >
        +
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
                  Workspace administration
                </p>
                <h2
                  id="create-user-title"
                  className="mt-1 text-xl font-bold text-slate-900"
                >
                  Create New User
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add a user and assign their workspace role.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close dialog"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                ×
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <CreateUserForm onSuccess={() => setIsOpen(false)} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
