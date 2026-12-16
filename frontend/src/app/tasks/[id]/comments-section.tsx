
"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Comment = {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
};

type Props = {
  taskId: string;
  authorId: string;
  initialComments: Comment[];
};

const textareaClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

function formatCommentDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function getInitials(author?: Comment["author"]) {
  if (!author) return "U";
  return `${author.firstName?.[0] ?? ""}${author.lastName?.[0] ?? ""}`.toUpperCase() || "U";
}

export default function CommentsSection({
  taskId,
  authorId,
  initialComments,
}: Props) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const commentsUrl = `/api/tasks/${taskId}/comments`;

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        setIsOpen(false);
        setError("");
        setEditingId(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, loading]);

  async function getErrorMessage(response: Response, fallback: string) {
    const data = await response.json().catch(() => ({}));
    return data.message || fallback;
  }

  async function handleCreate() {
    if (!content.trim()) {
      setError("Please enter a comment.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(commentsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          authorId,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Failed to create comment.")
        );
      }

      const newComment: Comment = await response.json();
      setComments((previous) => [...previous, newComment]);
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(comment: Comment) {
    setEditingId(comment.id);
    setEditContent(comment.content);
    setError("");
  }

  async function handleUpdate(commentId: string) {
    if (!editContent.trim()) {
      setError("Comment cannot be empty.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${commentsUrl}/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent.trim() }),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Failed to update comment.")
        );
      }

      const updatedComment: Comment = await response.json();

      setComments((previous) =>
        previous.map((comment) =>
          comment.id === commentId ? updatedComment : comment
        )
      );

      setEditingId(null);
      setEditContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (!window.confirm("Are you sure you want to delete this comment?")) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${commentsUrl}/${commentId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Failed to delete comment.")
        );
      }

      setComments((previous) =>
        previous.filter((comment) => comment.id !== commentId)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function closeModal() {
    if (loading) return;
    setIsOpen(false);
    setError("");
    setEditingId(null);
    setEditContent("");
  }

  return (
    <>
      {/* COMMENTS BUTTON */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
            💬
          </div>

          <div>
            <h2 className="text-base font-bold text-slate-900">
              Discussion & Comments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Discuss this task and share updates with your team.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setIsOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
        >
          <span>💬</span>
          View Comments
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
            {comments.length}
          </span>
        </button>
      </div>

      {/* COMMENTS POPUP */}
      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="comments-title"
              className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              {/* HEADER */}
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-6 py-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                    Task discussion
                  </p>

                  <h2
                    id="comments-title"
                    className="mt-1 text-2xl font-bold text-slate-900"
                  >
                    Comments
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Share updates and collaborate with your team.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  aria-label="Close comments"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {/* SCROLLABLE BODY */}
              <div className="overflow-y-auto p-5 sm:p-6">
                {/* ADD COMMENT */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <label
                    htmlFor="new-comment"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Add a comment
                  </label>

                  <textarea
                    id="new-comment"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Share an update, ask a question, or leave a note..."
                    rows={3}
                    maxLength={2000}
                    disabled={loading}
                    className={`${textareaClass} min-h-24 resize-y`}
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                      {content.length}/2000 characters
                    </p>

                    <button
                      type="button"
                      onClick={handleCreate}
                      disabled={loading || !content.trim()}
                      className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {loading ? "Please wait..." : "Post Comment"}
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </p>
                )}

                {/* COMMENT COUNT */}
                <div className="mb-4 mt-6 flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">
                    All Comments
                  </h3>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    {comments.length}{" "}
                    {comments.length === 1 ? "comment" : "comments"}
                  </span>
                </div>

                {/* COMMENT LIST */}
                <div className="space-y-3">
                  {comments.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-9 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-xl">
                        💬
                      </div>

                      <p className="mt-3 text-sm font-semibold text-slate-700">
                        No comments yet
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Be the first to share an update about this task.
                      </p>
                    </div>
                  ) : (
                    comments.map((comment) => (
                      <article
                        key={comment.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
                              {getInitials(comment.author)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {comment.author
                                  ? `${comment.author.firstName} ${comment.author.lastName}`
                                  : "User"}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                {comment.author?.role
                                  ? `${comment.author.role} · `
                                  : ""}
                                {formatCommentDate(comment.createdAt)}
                              </p>
                            </div>
                          </div>

                          {editingId !== comment.id && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEdit(comment)}
                                disabled={loading}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(comment.id)}
                                disabled={loading}
                                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>

                        {editingId === comment.id ? (
                          <div className="mt-4">
                            <textarea
                              value={editContent}
                              onChange={(e) =>
                                setEditContent(e.target.value)
                              }
                              rows={3}
                              maxLength={2000}
                              disabled={loading}
                              className={textareaClass}
                            />

                            <div className="mt-3 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditContent("");
                                  setError("");
                                }}
                                disabled={loading}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                              >
                                Cancel
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUpdate(comment.id)}
                                disabled={loading || !editContent.trim()}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                              >
                                {loading ? "Saving..." : "Save Changes"}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                            {comment.content}
                          </p>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </div>

              {/* FOOTER */}
              <div className="flex shrink-0 justify-end border-t border-slate-100 bg-white px-6 py-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Close
                </button>
              </div>
            </section>
          </div>,
          document.body
        )}
    </>
  );
}
