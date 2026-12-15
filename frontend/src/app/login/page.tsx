"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid email or password.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F1F5FB] px-4 py-8 text-slate-900">

      {/* Soft background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-200/50 blur-[110px]" />
        <div className="absolute -bottom-40 -right-32 h-[500px] w-[500px] rounded-full bg-indigo-200/40 blur-[110px]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(#64748b 1px, transparent 1px), linear-gradient(90deg, #64748b 1px, transparent 1px)",
            backgroundSize: "50px 50px",
          }}
        />
      </div>

      {/* Main login container */}
      <div className="relative z-10 grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-300/40 lg:grid-cols-2">

        {/* Left branding section */}
        <section className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EAF2FF] via-[#DCEAFF] to-[#C8DCFF] p-12 lg:flex">

          {/* Decorative circles */}
          <div className="absolute -right-24 top-24 h-72 w-72 rounded-full border border-blue-400/20" />
          <div className="absolute -right-12 top-36 h-52 w-52 rounded-full border border-blue-400/20" />
          <div className="absolute bottom-10 right-16 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />

          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold text-white shadow-lg shadow-blue-600/20">
              W
            </div>

            <p className="mt-5 text-sm font-bold tracking-[0.2em] text-blue-800">
              WORKFLOW MANAGEMENT
            </p>
          </div>

          <div className="relative max-w-md">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
              Work smarter. Stay organized.
            </p>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 xl:text-5xl">
              Bring your team&apos;s work together.
            </h1>

            <p className="mt-6 text-base leading-8 text-slate-600">
              Manage projects, organize tasks, collaborate with your team,
              and keep every important update in one workspace.
            </p>

            <div className="mt-10 flex flex-wrap gap-3">
              {["Projects", "Tasks", "Teams", "Collaboration"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-blue-200 bg-white/70 px-4 py-2 text-sm font-medium text-blue-800 shadow-sm"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <p className="relative text-xs font-medium text-slate-500">
            A smarter way to manage your everyday work.
          </p>
        </section>

        {/* Right login section */}
        <section className="flex min-h-[650px] items-center justify-center bg-white px-6 py-12 sm:px-12">
          <div className="w-full max-w-md">

            {/* Login heading */}
            <div className="mb-10 text-center lg:text-left">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-2xl font-bold text-white shadow-lg shadow-blue-600/20 lg:mx-0">
                W
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Welcome back
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Sign in to continue to your workspace.
              </p>
            </div>

            {/* Login form */}
            <form onSubmit={handleLogin} className="space-y-6">

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 transition hover:text-blue-800"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-10 border-t border-slate-200 pt-6 text-center">
              <p className="text-xs font-medium text-slate-500">
                Secure workspace access
              </p>

              <p className="mt-2 text-xs text-slate-400">
                © 2026 Workflow Management System
              </p>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
