"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type LiveNotification = {
  id: string;
  title: string;
  message: string;
  type: "TASK_ASSIGNED" | "TASK_UPDATED" | "COMMENT_ADDED" | "PROJECT_UPDATED";
  createdAt: string;
  actor: { firstName: string; lastName: string } | null;
};

// Other components (like the bell) listen for this browser event
export const NEW_NOTIFICATION_EVENT = "workflow:new-notification";

const ICONS: Record<LiveNotification["type"], string> = {
  TASK_ASSIGNED: "📋",
  TASK_UPDATED: "🔄",
  COMMENT_ADDED: "💬",
  PROJECT_UPDATED: "📁",
};

const SHOW_FOR_MS = 6000;
const MAX_POPUPS = 3;

export default function LiveNotifications() {
  const router = useRouter();
  const [popups, setPopups] = useState<LiveNotification[]>([]);

  useEffect(() => {
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 5000;
    let stopped = false;

    function connect() {
      source = new EventSource("/api/notifications/stream");

      source.onopen = () => {
        retryDelay = 5000;
      };

      source.addEventListener("notification", (event) => {
        let notification: LiveNotification;
        try {
          notification = JSON.parse((event as MessageEvent).data);
        } catch {
          return;
        }

        // Tell the bell (and anything else) that a new one arrived
        window.dispatchEvent(
          new CustomEvent(NEW_NOTIFICATION_EVENT, { detail: notification }),
        );

        setPopups((current) =>
          [notification, ...current.filter((item) => item.id !== notification.id)].slice(
            0,
            MAX_POPUPS,
          ),
        );

        setTimeout(() => {
          setPopups((current) => current.filter((item) => item.id !== notification.id));
        }, SHOW_FOR_MS);
      });

      // If the connection drops (backend restarted, logged out, Wi-Fi),
      // try again a little later, waiting longer each time (up to 1 minute)
      source.onerror = () => {
        source?.close();
        if (stopped) return;
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 60000);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      source?.close();
    };
  }, []);

  if (popups.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-[340px] max-w-[calc(100vw-3rem)] flex-col gap-3"
    >
      {popups.map((notification) => (
        <div
          key={notification.id}
          role="status"
          className="pointer-events-auto flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl ring-1 ring-black/5"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg">
            {ICONS[notification.type] ?? "🔔"}
          </div>

          <button
            type="button"
            onClick={() => {
              setPopups((current) => current.filter((item) => item.id !== notification.id));
              router.push("/notifications");
            }}
            className="min-w-0 flex-1 text-left"
          >
            <p className="text-sm font-bold text-slate-900">{notification.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-600">
              {notification.message}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-blue-600">View notifications →</p>
          </button>

          <button
            type="button"
            aria-label="Close"
            onClick={() =>
              setPopups((current) => current.filter((item) => item.id !== notification.id))
            }
            className="h-6 w-6 shrink-0 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
