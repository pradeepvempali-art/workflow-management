
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
};

type ProjectMemberFormProps = {
  projectId: string;
  existingMemberIds: string[];
};

export default function ProjectMemberForm({
  projectId,
  existingMemberIds,
}: ProjectMemberFormProps) {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("MEMBER");

  const [isOpen, setIsOpen] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        setError("");

        const response = await fetch("/api/users", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load users");
        }

        const availableUsers: User[] = data.filter(
          (user: User) =>
            user.isActive &&
            !existingMemberIds.includes(user.id)
        );

        setUsers(availableUsers);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load users"
        );
      } finally {
        setLoadingUsers(false);
      }
    }

    loadUsers();
  }, [existingMemberIds]);

  function closeModal() {
    if (submitting) return;

    setIsOpen(false);
    setUserId("");
    setRole("MEMBER");
    setError("");
    setSuccess("");
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        closeModal();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, submitting]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!userId) {
      setError("Please select a user.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            role,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Failed to add project member"
        );
      }

      setSuccess("Project member added successfully!");
      setUserId("");
      setRole("MEMBER");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50";

  return (
    <>
      {/* OPEN MODAL BUTTON */}
      <div className="mt-8">
        <button
          type="button"
          onClick={() => {
            setError("");
            setSuccess("");
            setIsOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-200"
        >
          <span className="text-lg leading-none">+</span>
          Add Project Member
        </button>
      </div>

      {/* ADD MEMBER MODAL */}
      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-project-member-title"
              className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              {/* HEADER */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white px-6 py-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                    Project management
                  </p>

                  <h2
                    id="add-project-member-title"
                    className="mt-1 text-2xl font-bold text-slate-900"
                  >
                    Add Project Member
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Add a team member and assign their project role.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  aria-label="Close popup"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {/* FORM */}
              <form onSubmit={handleSubmit} className="space-y-5 p-6">
                <div>
                  <label
                    htmlFor="project-member-user"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Select User *
                  </label>

                  <select
                    id="project-member-user"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    disabled={loadingUsers || users.length === 0 || submitting}
                    className={inputClass}
                    required
                  >
                    <option value="">
                      {loadingUsers
                        ? "Loading users..."
                        : users.length === 0
                          ? "No available active users"
                          : "Choose a user"}
                    </option>

                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.firstName} {user.lastName} ({user.email})
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-slate-400">
                    Only active users who are not already project members are shown.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="project-member-role"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Project Role *
                  </label>

                  <select
                    id="project-member-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={submitting}
                    className={inputClass}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="MANAGER">Manager</option>
                    <option value="OWNER">Owner</option>
                  </select>

                  <p className="mt-2 text-xs text-slate-400">
                    Select the level of access for this project member.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                {success && (
                  <div
                    role="status"
                    className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700"
                  >
                    {success}
                  </div>
                )}

                {/* FOOTER */}
                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={submitting}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      loadingUsers ||
                      users.length === 0 ||
                      !userId
                    }
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "Adding Member..." : "Add Member"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )}
    </>
  );
}
