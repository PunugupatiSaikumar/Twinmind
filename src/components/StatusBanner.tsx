"use client";

interface StatusBannerProps {
  isOffline: boolean;
}

export function StatusBanner({ isOffline }: StatusBannerProps) {
  if (!isOffline) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-slate-300 bg-slate-100 px-5 py-4 shadow-sm shadow-slate-200/60">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-700">
        Offline
      </p>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-800">
        You appear to be offline. Recording can continue, but requests that need the network are temporarily blocked until you reconnect.
      </p>
    </section>
  );
}
