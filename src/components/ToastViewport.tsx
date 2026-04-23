"use client";

import { useEffect } from "react";

import { useSessionStore } from "@/store/useSessionStore";

export function ToastViewport() {
  const notifications = useSessionStore((state) => state.notifications);
  const dismissNotification = useSessionStore((state) => state.dismissNotification);

  useEffect(() => {
    if (notifications.length === 0) {
      return;
    }

    const timers = notifications.map((notification) =>
      window.setTimeout(() => dismissNotification(notification.id), 4500),
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [dismissNotification, notifications]);

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-3 px-4 sm:px-0">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={[
            "pointer-events-auto rounded-2xl border px-4 py-3 text-sm shadow-lg",
            notification.kind === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-sky-200 bg-sky-50 text-sky-800",
          ].join(" ")}
        >
          {notification.message}
        </div>
      ))}
    </div>
  );
}
