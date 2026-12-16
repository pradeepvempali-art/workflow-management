
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type CreateTeamFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

export default function CreateTeamForm({
  onSuccess,
  onCancel,
}: CreateTeamFormProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const labelClass = "block text-sm font-semibold text-slate-700";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter a team name.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Failed to create team"
        );
      }

      setName("");
      setDescription("");

      router.refresh();
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className={labelClass}>
          Team Name <span className="text-rose-500">*</span>
        </label>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
          className={inputClass}
          placeholder="e.g. Engineering Team"
        />

        <p className="mt-1 text-right text-xs text-slate-400">
          {name.length}/100 characters
        </p>
      </div>

      <div>
        <label className={labelClass}>Team Description</label>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          className={`${inputClass} min-h-[130px] resize-y`}
          placeholder="Describe the team's responsibilities and goals..."
          rows={4}
        />

        <p className="mt-1 text-right text-xs text-slate-400">
          {description.length}/500 characters
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creating Team..." : "Create Team"}
        </button>
      </div>
    </form>
  );
}
