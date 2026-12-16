
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
};

const roleDetails: Record<UserRole, string> = {
  ADMIN: "Full access to manage users, projects and workspace settings.",
  MANAGER: "Manage teams, projects and assigned employee activities.",
  EMPLOYEE: "Access assigned tasks and collaborate with the team.",
};

export default function EditUserForm({
  userId,
}: {
  userId: string;
}) {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("EMPLOYEE");
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUser() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/users/${userId}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load employee");
        }

        const user: User = data;

        setFirstName(user.firstName);
        setLastName(user.lastName);
        setEmail(user.email);
        setRole(user.role);
        setIsActive(user.isActive);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load employee"
        );
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [userId]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
          isActive,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "Failed to update employee");
      }

      router.push("/users");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 disabled:bg-slate-50";

  const fullName =
    `${firstName} ${lastName}`.trim() || "Employee Name";

  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "E";

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
        <p className="mt-4 text-sm font-medium text-slate-500">
          Loading employee information...
        </p>
      </div>
    );
  }

  if (error && !firstName) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* EMPLOYEE PROFILE */}
      <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xl font-bold text-white shadow-md">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Employee Profile
          </p>
          <h3 className="mt-1 truncate text-lg font-bold text-slate-900">
            {fullName}
          </h3>
          <p className="truncate text-sm text-slate-500">
            {email || "Employee account"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            isActive
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {/* PERSONAL INFORMATION */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Personal Information</h3>
            <p className="text-xs text-slate-500">
              Update the employee's basic details.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              First Name *
            </label>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              maxLength={100}
              placeholder="Enter first name"
              className={inputClass}
              disabled={saving}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Last Name *
            </label>
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              maxLength={100}
              placeholder="Enter last name"
              className={inputClass}
              disabled={saving}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Email Address *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={255}
            placeholder="employee@example.com"
            className={inputClass}
            disabled={saving}
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* ACCESS AND PERMISSIONS */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 3 20 7v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V7l8-4Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Access & Permissions</h3>
            <p className="text-xs text-slate-500">
              Choose the employee's workspace role.
            </p>
          </div>
        </div>

        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Employee Role *
        </label>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          className={inputClass}
          disabled={saving}
        >
          <option value="EMPLOYEE">Employee</option>
          <option value="MANAGER">Manager</option>
          <option value="ADMIN">Admin</option>
        </select>

        <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
            Selected role permissions
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {roleDetails[role]}
          </p>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* ACCOUNT STATUS */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m8 12 2.5 2.5L16 9" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Account Status</h3>
            <p className="text-xs text-slate-500">
              Control employee application access.
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-blue-200 hover:bg-blue-50/40">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {isActive ? "Account is active" : "Account is inactive"}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {isActive
                ? "This employee can access the application."
                : "This employee's account is currently disabled."}
            </p>
          </div>

          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={saving}
              className="peer sr-only"
            />
            <span className="h-7 w-12 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 peer-focus:ring-4 peer-focus:ring-emerald-100 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
          </span>
        </label>
      </section>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* FORM ACTIONS */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-400">
          Make sure the employee information is correct before saving.
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.push("/users")}
            disabled={saving}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              !firstName.trim() ||
              !lastName.trim() ||
              !email.trim()
            }
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
