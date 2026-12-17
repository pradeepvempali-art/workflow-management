
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { NEW_NOTIFICATION_EVENT } from "./live-notifications";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
};

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // Show account actions only on Dashboard
  const showHeaderActions = pathname === "/";

  async function fetchUser() {
    try {
      const response = await fetch("/api/auth/me", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user profile");
      }

      const data = await response.json();
      setUser(data.user ?? data);
    } catch (error) {
      console.error("User profile error:", error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  async function fetchUnreadCount() {
    try {
      const response = await fetch(
        "/api/notifications/unread-count",
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch unread count");
      }

      const count: number = await response.json();
      setUnreadCount(count);
    } catch (error) {
      console.error("Notification count error:", error);
    }
  }

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setUser(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    if (showHeaderActions) {
      fetchUser();
      fetchUnreadCount();
    } else {
      setLoading(false);
    }
  }, [showHeaderActions]);

  // Live update: add 1 to the bell when a new notification arrives
  useEffect(() => {
    function handleNewNotification() {
      setUnreadCount((count) => count + 1);
    }

    window.addEventListener(NEW_NOTIFICATION_EVENT, handleNewNotification);
    return () =>
      window.removeEventListener(NEW_NOTIFICATION_EVENT, handleNewNotification);
  }, []);

  return (
    <header className="flex min-h-[92px] items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Workflow Management
        </h2>

        <p className="text-sm text-slate-500">
          Manage your workspace efficiently
        </p>
      </div>

      {showHeaderActions && (
        <div className="flex items-center gap-5">
          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setShowNotifications((previous) => !previous)
              }
              className="relative rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              aria-label="Toggle notifications"
            >
              <span className="text-xl">🔔</span>

              {unreadCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border bg-white p-4 shadow-lg">
                <h3 className="font-semibold">Notifications</h3>

                <p className="mt-2 text-sm text-slate-500">
                  You have {unreadCount} unread notifications.
                </p>

                <Link
                  href="/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="mt-4 block rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
                >
                  View All Notifications
                </Link>
              </div>
            )}
          </div>

          {/* Logged-in User */}
          <div className="flex items-center gap-3">
            {loading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : user ? (
              <>
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {user.firstName} {user.lastName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {user.role}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
