import { SuggestionCard } from "@/components/SuggestionCard";
import type { Suggestion, SuggestionBatch as SuggestionBatchType } from "@/types";

interface SuggestionBatchProps {
  batch: SuggestionBatchType;
  onSuggestionClick?: (suggestion: Suggestion) => void;
  disableSuggestionClick?: boolean;
}

export function SuggestionBatch({
  batch,
  onSuggestionClick,
  disableSuggestionClick = false,
}: SuggestionBatchProps) {
  return (
    <section className="rounded-3xl border border-slate-100 bg-slate-50/80 p-4 shadow-sm shadow-slate-200/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
          Batch · {batch.suggestions.length} cards
        </p>
        <time className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-muted shadow-sm">
          {new Date(batch.createdAt).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>
      </div>

      <div className="space-y-3">
        {batch.suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            onClick={onSuggestionClick}
            disabled={disableSuggestionClick}
          />
        ))}
      </div>
    </section>
  );
}
