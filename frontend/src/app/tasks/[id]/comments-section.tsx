
"use client";

import { useState } from "react";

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

  const commentsUrl = `/api/tasks/${taskId}/comments`;

  async function getErrorMessage(response: Response, fallback: string) {
    const data = await response.json().catch(() => ({}));
    return data.message || fallback;
  }

  // CREATE COMMENT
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
        headers: {
          "Content-Type": "application/json",
        },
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

  // START EDITING
  function handleEdit(comment: Comment) {
    setEditingId(comment.id);
    setEditContent(comment.content);
    setError("");
  }

  // UPDATE COMMENT
  async function handleUpdate(commentId: string) {
    if (!editContent.trim()) {
      setError("Comment cannot be empty.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${commentsUrl}/${commentId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: editContent.trim(),
          }),
        }
      );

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

  // DELETE COMMENT
  async function handleDelete(commentId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${commentsUrl}/${commentId}`,
        {
          method: "DELETE",
        }
      );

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

  return (
    <section className="mt-8 border-t pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Comments</h2>
        <span className="text-sm text-slate-500">
          {comments.length} comment(s)
        </span>
      </div>

      <div className="mt-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write a comment..."
          rows={3}
          className="w-full rounded-lg border p-3 outline-none focus:border-blue-500"
        />

        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || !content.trim()}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Please wait..." : "Add Comment"}
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-6 space-y-4">
        {comments.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
            No comments available. Be the first to comment.
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {comment.author
                      ? `${comment.author.firstName} ${comment.author.lastName}`
                      : "User"}
                  </p>

                  {comment.author && (
                    <p className="text-xs text-slate-500">
                      {comment.author.email}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(comment.createdAt).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </p>
                </div>

                {editingId !== comment.id && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(comment)}
                      disabled={loading}
                      className="rounded-md border px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-50"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      disabled={loading}
                      className="rounded-md border border-red-200 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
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
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border p-3 outline-none focus:border-blue-500"
                  />

                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditContent("");
                        setError("");
                      }}
                      disabled={loading}
                      className="rounded-md border px-3 py-2 text-sm"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdate(comment.id)}
                      disabled={loading || !editContent.trim()}
                      className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 whitespace-pre-wrap text-slate-700">
                  {comment.content}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
