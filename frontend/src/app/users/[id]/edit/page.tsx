
import Link from "next/link";
import { Suspense } from "react";
import EditUserForm from "./edit-user-form";

async function EditUserContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mt-8 max-w-2xl rounded-xl border bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold">
        Edit Employee
      </h1>

      <EditUserForm userId={id} />
    </div>
  );
}

export default function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link
        href="/users"
        className="text-blue-600 hover:underline"
      >
        ← Back to Employees
      </Link>

      <Suspense
        fallback={
          <p className="mt-8 text-slate-500">
            Loading employee...
          </p>
        }
      >
        <EditUserContent params={params} />
      </Suspense>
    </main>
  );
}
