
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import CreateUserForm from "./create-user-form";
import UserActions from "./user-actions";

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
};

async function getCurrentUserRole(): Promise<UserRole | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) return null;

  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      decoded.role === "ADMIN" ||
      decoded.role === "MANAGER" ||
      decoded.role === "EMPLOYEE"
    ) {
      return decoded.role;
    }

    return null;
  } catch {
    return null;
  }
}

async function getUsers(): Promise<User[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    throw new Error("Please login to view employees");
  }

  const backendUrl =
    process.env.BACKEND_URL || "http://localhost:4000";

  const response = await fetch(`${backendUrl}/api/users`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message || "Failed to fetch employees"
    );
  }

  return response.json();
}

async function EmployeesContent() {
  const users = await getUsers();
  const currentRole = await getCurrentUserRole();
  const isAdmin = currentRole === "ADMIN";

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-semibold">
        All Employees
      </h2>

      {users.length === 0 ? (
        <p className="mt-6 text-slate-500">
          No employees found.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Created</th>
                {isAdmin && (
                  <th className="px-5 py-4">Actions</th>
                )}
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t">
                  <td className="px-5 py-4 font-medium">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="px-5 py-4">{user.email}</td>
                  <td className="px-5 py-4">{user.role}</td>
                  <td className="px-5 py-4">
                    <span
                      className={
                        user.isActive
                          ? "rounded-full bg-green-50 px-3 py-1 text-xs text-green-700"
                          : "rounded-full bg-red-50 px-3 py-1 text-xs text-red-700"
                      }
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {new Date(user.createdAt).toLocaleDateString("en-IN")}
                  </td>

                  {isAdmin && (
                    <td className="px-5 py-4">
                      <UserActions user={user} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

async function EmployeesPageContent() {
  await connection();

  const currentRole = await getCurrentUserRole();
  const isAdmin = currentRole === "ADMIN";

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold">
        Employees Management
      </h1>

      {isAdmin && (
        <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            Create New Employee
          </h2>
          <CreateUserForm />
        </div>
      )}

      <EmployeesContent />
    </main>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense
      fallback={
        <p className="p-8 text-slate-500">
          Loading employees...
        </p>
      }
    >
      <EmployeesPageContent />
    </Suspense>
  );
}
