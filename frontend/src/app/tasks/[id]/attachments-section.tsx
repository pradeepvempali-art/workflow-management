"use client";

import { useEffect, useRef, useState } from "react";

type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploaderId: string;
  uploader?: { id: string; firstName: string; lastName: string };
  createdAt: string;
};

type Upload = {
  key: string;
  name: string;
  progress: number;
};

// Keep these the same as the backend (attachments.service.js)
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".txt", ".csv",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".zip",
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function fileBadge(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "pdf") return { label: "PDF", style: "bg-rose-50 text-rose-700" };
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(extension))
    return { label: "IMG", style: "bg-violet-50 text-violet-700" };
  if (["doc", "docx", "txt"].includes(extension))
    return { label: "DOC", style: "bg-blue-50 text-blue-700" };
  if (["xls", "xlsx", "csv"].includes(extension))
    return { label: "XLS", style: "bg-emerald-50 text-emerald-700" };
  if (["ppt", "pptx"].includes(extension))
    return { label: "PPT", style: "bg-orange-50 text-orange-700" };
  if (extension === "zip") return { label: "ZIP", style: "bg-amber-50 text-amber-700" };
  return { label: "FILE", style: "bg-slate-100 text-slate-600" };
}

function checkFile(file: File) {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `"${file.name}": this file type is not allowed.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_FILE_SIZE) return `"${file.name}" is larger than 10 MB.`;
  return null;
}

// fetch() cannot report upload progress, so this uses XMLHttpRequest
function uploadFile(
  taskId: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/tasks/${encodeURIComponent(taskId)}/attachments`);
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      const data = xhr.response ?? {};
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as Attachment);
      } else {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        reject(
          new Error(
            xhr.status === 413
              ? `"${file.name}" is larger than 10 MB.`
              : message || `Could not upload "${file.name}".`,
          ),
        );
      }
    };

    xhr.onerror = () => reject(new Error(`Could not upload "${file.name}". Check your connection.`));
    xhr.send(formData);
  });
}

export default function AttachmentsSection({
  taskId,
  userId,
  userRole,
}: {
  taskId: string;
  userId: string;
  userRole: "ADMIN" | "MANAGER" | "EMPLOYEE";
}) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isManager = userRole === "ADMIN" || userRole === "MANAGER";

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/tasks/${encodeURIComponent(taskId)}/attachments`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Could not load attachments.");
        if (!cancelled) setAttachments(Array.isArray(data) ? data : []);
      })
      .catch((error: Error) => {
        if (!cancelled) setErrors([error.message]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [taskId]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const problems: string[] = [];

    // Upload one file at a time
    for (const file of files) {
      const problem = checkFile(file);
      if (problem) {
        problems.push(problem);
        continue;
      }

      const key = `${file.name}-${Date.now()}-${Math.random()}`;
      setUploads((current) => [...current, { key, name: file.name, progress: 0 }]);

      try {
        const attachment = await uploadFile(taskId, file, (progress) =>
          setUploads((current) =>
            current.map((upload) => (upload.key === key ? { ...upload, progress } : upload)),
          ),
        );
        setAttachments((current) => [attachment, ...current]);
      } catch (error) {
        problems.push(error instanceof Error ? error.message : `Could not upload "${file.name}".`);
      } finally {
        setUploads((current) => current.filter((upload) => upload.key !== key));
      }
    }

    setErrors(problems);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleDelete(attachment: Attachment) {
    if (!window.confirm(`Delete "${attachment.fileName}"? This cannot be undone.`)) return;

    setDeletingId(attachment.id);
    setErrors([]);

    try {
      const response = await fetch(
        `/api/tasks/${encodeURIComponent(taskId)}/attachments/${encodeURIComponent(attachment.id)}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not delete the file.");

      setAttachments((current) => current.filter((item) => item.id !== attachment.id));
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Could not delete the file."]);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-xl">
            📎
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Attachments</h2>
            <p className="mt-1 text-sm text-slate-500">
              Share files for this task. Up to 10 MB each.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
          {attachments.length} {attachments.length === 1 ? "file" : "files"}
        </span>
      </div>

      {/* DROP ZONE */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload files: click to choose, or drop files here"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
          dragOver
            ? "border-blue-400 bg-blue-50"
            : "border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40"
        }`}
      >
        <span className="text-2xl text-blue-600">⇪</span>
        <p className="mt-2 text-sm font-bold text-slate-800">
          Drop files here, or <span className="text-blue-600 underline">choose files</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          PDF, images, Word, Excel, PowerPoint, CSV, TXT or ZIP
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="hidden"
          onChange={(event) => handleFiles(event.target.files)}
        />
      </div>

      {/* UPLOAD PROGRESS */}
      {uploads.length > 0 && (
        <ul className="mt-4 space-y-2">
          {uploads.map((upload) => (
            <li key={upload.key} className="rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span className="truncate">{upload.name}</span>
                <span>{upload.progress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${upload.progress}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ERRORS */}
      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      )}

      {/* FILE LIST */}
      <div className="mt-5">
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading files…</p>
        ) : attachments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No files attached yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {attachments.map((attachment) => {
              const badge = fileBadge(attachment.fileName);
              const canDelete = isManager || attachment.uploaderId === userId;

              return (
                <li key={attachment.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[10px] font-extrabold ${badge.style}`}
                  >
                    {badge.label}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900" title={attachment.fileName}>
                      {attachment.fileName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatSize(attachment.size)}
                      {attachment.uploader &&
                        ` · ${attachment.uploader.firstName} ${attachment.uploader.lastName}`}
                      {` · ${formatDate(attachment.createdAt)}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
href={`/api/tasks/${encodeURIComponent(taskId)}/attachments/${encodeURIComponent(attachment.id)}/download`}
                      className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      Download
                    </a>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(attachment)}
                        disabled={deletingId === attachment.id}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                      >
                        {deletingId === attachment.id ? "Deleting…" : "Delete"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
