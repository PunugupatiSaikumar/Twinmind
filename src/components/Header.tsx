"use client";

import type { MouseEvent } from "react";

import { ExportButton } from "@/components/ExportButton";

interface HeaderProps {
  onOpenSettings: () => void;
}

export function Header({ onOpenSettings }: HeaderProps) {
  const handleSettingsClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    onOpenSettings();
  };

  return (
    <header className="overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/85 px-5 py-4 shadow-xl shadow-slate-200/70 backdrop-blur sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-700">
            TwinMind
          </p>
          <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Live Meeting Copilot
            </h1>
            <span className="pb-1 text-xs font-medium text-muted">Transcript · Suggestions · Chat</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSettingsClick}
            className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 active:translate-y-0"
          >
            Settings
          </button>
          <ExportButton />
        </div>
      </div>
    </header>
  );
}
