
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

// ---------------- AUTH ----------------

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

// ---------------- API ----------------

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

// ---------------- HELPERS ----------------

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function roleStyle(role: UserRole) {
  const styles: Record<UserRole, string> = {
    ADMIN: "bg-violet-50 text-violet-700 border-violet-200",
    MANAGER: "bg-blue-50 text-blue-700 border-blue-200",
    EMPLOYEE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  return styles[role];
}

function avatarStyle(role: UserRole) {
  const styles: Record<UserRole, string> = {
    ADMIN: "from-violet-500 to-indigo-600",
    MANAGER: "from-blue-500 to-cyan-600",
    EMPLOYEE: "from-emerald-500 to-teal-600",
  };

  return styles[role];
}

// ---------------- STAT CARD ----------------

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${color}`}>
          {icon}
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-2/3 rounded-full bg-blue-500" />
        </div>
      </div>
    </div>
  );
}

// ---------------- EMPLOYEE CARD ----------------

function EmployeeCard({
  user,
  isAdmin,
}: {
  user: User;
  isAdmin: boolean;
}) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5">
      {/* TOP ACCENT */}
      <div
        className={`h-1.5 w-full bg-gradient-to-r ${avatarStyle(user.role)}`}
      />

      <div className="p-5">
        {/* PROFILE */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-extrabold text-white shadow-md ${avatarStyle(user.role)}`}
            >
              {getInitials(user.firstName, user.lastName)}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900">
                {user.firstName} {user.lastName}
              </h3>

              <p className="mt-1 truncate text-xs text-slate-500">
                {user.email}
              </p>
            </div>
          </div>

          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              user.isActive ? "bg-emerald-500" : "bg-rose-500"
            }`}
            title={user.isActive ? "Active" : "Inactive"}
          />
        </div>

        {/* ROLE AND STATUS */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold tracking-wide ${roleStyle(user.role)}`}
          >
            {user.role}
          </span>

          <span
            className={`rounded-lg px-3 py-1.5 text-[10px] font-bold ${
              user.isActive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {user.isActive ? "● Active" : "● Inactive"}
          </span>
        </div>

        {/* DETAILS */}
        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Employee ID
            </span>
            <span className="font-semibold text-slate-700">
              {user.id.slice(0, 8)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Joined date
            </span>
            <span className="font-semibold text-slate-700">
              {formatDate(user.createdAt)}
            </span>
          </div>
        </div>

        {/* ACTIONS */}
        {isAdmin && (
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-[11px] font-medium text-slate-400">
              Manage employee
            </span>

            <UserActions user={user} />
          </div>
        )}
      </div>
    </article>
  );
}

// ---------------- EMPLOYEES CONTENT ----------------

async function EmployeesContent() {
  const users = await getUsers();
  const currentRole = await getCurrentUserRole();
  const isAdmin = currentRole === "ADMIN";

  const totalEmployees = users.length;
  const activeEmployees = users.filter(
    (user) => user.isActive
  ).length;
  const inactiveEmployees = users.filter(
    (user) => !user.isActive
  ).length;
  const managers = users.filter(
    (user) => user.role === "MANAGER"
  ).length;

  const stats = [
    {
      title: "Total Employees",
      value: totalEmployees,
      subtitle: "Registered workspace users",
      icon: "♙",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Active Employees",
      value: activeEmployees,
      subtitle: "Currently active accounts",
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Managers",
      value: managers,
      subtitle: "Management team",
      icon: "♔",
      color: "bg-violet-50 text-violet-700",
    },
    {
      title: "Inactive Employees",
      value: inactiveEmployees,
      subtitle: "Inactive accounts",
      icon: "◷",
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <>
      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      {/* DIRECTORY */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                Employee Directory
              </h2>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {totalEmployees} members
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Your workspace people and their account information.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-emerald-700">
              {activeEmployees} Active
            </span>

            <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600">
              {totalEmployees} Total
            </span>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
              ♙
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-800">
              No employees yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Add employees to start building your workspace team.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {users.map((user) => (
              <EmployeeCard
                key={user.id}
                user={user}
                isAdmin={isAdmin}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

// ---------------- MAIN PAGE ----------------

async function EmployeesPageContent() {
  await connection();

  const currentRole = await getCurrentUserRole();
  const isAdmin = currentRole === "ADMIN";

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">

        {/* HEADER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111c3d] via-[#1e3a8a] to-[#2563eb] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-white/[0.04]" />

          <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-200">
                <span>Workspace</span>
                <span>/</span>
                <span>People</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                People & Employees
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Manage your workforce, organize employee accounts
                and keep your team connected.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                  Team members
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  {/* Filled by the directory below */}
                  Workspace
                </p>
              </div>

              {isAdmin && (
                <a
                  href="#create-employee"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
                >
                  <span className="text-xl">+</span>
                  Add Employee
                </a>
              )}
            </div>
          </div>
        </section>

        {/* EMPLOYEE DATA */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading employee information...
            </div>
          }
        >
          <EmployeesContent />
        </Suspense>

        {/* CREATE EMPLOYEE */}
        {isAdmin && (
          <section
            id="create-employee"
            className="scroll-mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/70 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700">
                +
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Add a new employee
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter employee details to create a workspace account.
                </p>
              </div>
            </div>

            <div className="p-6">
              <CreateUserForm />
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Workflow Management</span>
          <span>People & Employee Management</span>
        </footer>
      </div>
    </main>
  );
}

// ---------------- EXPORT ----------------

export default function EmployeesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="mt-3 text-sm text-slate-500">
              Loading employees...
            </p>
          </div>
        </div>
      }
    >
      <EmployeesPageContent />
    </Suspense>
  );
}
