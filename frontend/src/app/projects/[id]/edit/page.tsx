
import Link from "next/link";
import { Suspense } from "react";
import EditProjectForm from "./edit-project-form";

async function EditProjectContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mt-8 max-w-2xl rounded-xl border bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold">
        Edit Project
      </h1>

      <EditProjectForm projectId={id} />
    </div>
  );
}

export default function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link
        href="/projects"
        className="text-blue-600 hover:underline"
      >
        ← Back to Projects
      </Link>

      <Suspense
        fallback={
          <p className="mt-8 text-slate-500">
            Loading edit page...
          </p>
        }
      >
        <EditProjectContent params={params} />
      </Suspense>
    </main>
  );
}
 