"use client";

import type { MouseEvent } from "react";

import { SuggestionBatch } from "@/components/SuggestionBatch";
import { useSessionStore } from "@/store/useSessionStore";
import type { Suggestion } from "@/types";

interface SuggestionsPanelProps {
  error: string | null;
  onRefresh: () => Promise<void>;
  canRefresh: boolean;
  onSuggestionClick?: (suggestion: Suggestion) => Promise<void> | void;
  disableSuggestionClick?: boolean;
}

export function SuggestionsPanel({
  error,
  onRefresh,
  canRefresh,
  onSuggestionClick,
  disableSuggestionClick = false,
}: SuggestionsPanelProps) {
  const transcriptChunks = useSessionStore((state) => state.transcriptChunks);
  const suggestionBatches = useSessionStore((state) => state.suggestionBatches);
  const isGeneratingSuggestions = useSessionStore((state) => state.isGeneratingSuggestions);
  const isTranscribing = useSessionStore((state) => state.isTranscribing);

  const hasTranscript = transcriptChunks.some((chunk) => chunk.text.trim().length > 0);

  const refreshLabel = isTranscribing
    ? "Updating"
    : isGeneratingSuggestions
      ? "Refreshing"
      : "Refresh";

  const handleRefreshClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    void onRefresh();
  };

  return (
    <article className="flex min-h-[520px] flex-col rounded-[1.75rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-slate-200/70 backdrop-blur xl:min-h-[calc(100vh-12rem)]">
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Guide</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">Suggestions</h2>
          <p className="mt-1 text-xs text-muted">Newest batch first, scan-ready previews</p>
        </div>
        <button
          type="button"
          onClick={handleRefreshClick}
          disabled={!canRefresh}
          className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 active:translate-y-0 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none"
        >
          {refreshLabel}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4 pr-1">
        {isGeneratingSuggestions ? (
          <SuggestionSkeleton />
        ) : suggestionBatches.length > 0 ? (
          <div className="space-y-4">
            {suggestionBatches.map((batch) => (
              <SuggestionBatch
                key={batch.id}
                batch={batch}
                onSuggestionClick={onSuggestionClick}
                disableSuggestionClick={disableSuggestionClick}
              />
            ))}
          </div>
        ) : (
          <div className="flex h-full min-h-[280px] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <div>
              <p className="text-sm font-semibold text-ink">No suggestions yet</p>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                {hasTranscript
                  ? "Refresh to generate three useful suggestions from the latest transcript."
                  : "Suggestions will appear after transcript context is available."}
              </p>
            </div>
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
    </article>
  );
}

function SuggestionSkeleton() {
  return (
    <div className="space-y-3" aria-label="Generating suggestions">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-100 bg-slate-50/90 p-4 shadow-sm shadow-slate-200/40"
        >
          <div className="h-5 w-28 animate-pulse rounded-full bg-slate-200" />
          <div className="mt-4 h-4 w-4/5 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-3 w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}
