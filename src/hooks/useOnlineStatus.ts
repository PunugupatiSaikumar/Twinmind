"use client";

import { useEffect, useRef } from "react";

import { notifyInfo } from "@/lib/errors";
import { useSessionStore } from "@/store/useSessionStore";

export function useOnlineStatus() {
  const setIsOffline = useSessionStore((state) => state.setIsOffline);
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const previousOnlineRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncStatus = () => {
      const isOnline = window.navigator.onLine;
      setIsOffline(!isOnline);

      if (previousOnlineRef.current !== null && previousOnlineRef.current !== isOnline) {
        notifyInfo(isOnline ? "Back online. You can continue your session." : "You are offline. Some actions are temporarily blocked.");
      }

      previousOnlineRef.current = isOnline;
    };

    if (hasHydrated) {
      syncStatus();
    }

    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);

    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, [hasHydrated, setIsOffline]);
}
