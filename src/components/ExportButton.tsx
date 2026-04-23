"use client";

import type { MouseEvent } from "react";

import { buildSessionExportData, downloadSessionExport } from "@/lib/export";
import { useSessionStore } from "@/store/useSessionStore";

export function ExportButton() {
  const apiKey = useSessionStore((state) => state.apiKey);
  const suggestionsPrompt = useSessionStore((state) => state.suggestionsPrompt);
  const detailPrompt = useSessionStore((state) => state.detailPrompt);
  const chatPrompt = useSessionStore((state) => state.chatPrompt);
  const suggestionsContextWindow = useSessionStore((state) => state.suggestionsContextWindow);
  const detailContextWindow = useSessionStore((state) => state.detailContextWindow);
  const chatContextWindow = useSessionStore((state) => state.chatContextWindow);
  const transcriptChunks = useSessionStore((state) => state.transcriptChunks);
  const suggestionBatches = useSessionStore((state) => state.suggestionBatches);
  const chatMessages = useSessionStore((state) => state.chatMessages);

  const hasSessionData =
    transcriptChunks.length > 0 || suggestionBatches.length > 0 || chatMessages.length > 0;

  const handleExport = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!hasSessionData) {
      return;
    }

    const exportData = buildSessionExportData({
      settings: {
        apiKey,
        suggestionsPrompt,
        detailPrompt,
        chatPrompt,
        suggestionsContextWindow,
        detailContextWindow,
        chatContextWindow,
      },
      transcriptChunks,
      suggestionBatches,
      chatMessages,
    });

    downloadSessionExport(exportData);
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={!hasSessionData}
      className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 active:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
    >
      Export
    </button>
  );
}
