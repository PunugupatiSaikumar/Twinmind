import type { MouseEvent } from "react";

import type { Suggestion } from "@/types";

interface SuggestionCardProps {
  suggestion: Suggestion;
  onClick?: (suggestion: Suggestion) => void;
  disabled?: boolean;
}

const typeStyles: Record<Suggestion["type"], string> = {
  ANSWER: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  QUESTION: "bg-sky-100 text-sky-800 ring-sky-200",
  TALKING_POINT: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  FACT_CHECK: "bg-amber-100 text-amber-800 ring-amber-200",
  INSIGHT: "bg-rose-100 text-rose-800 ring-rose-200",
};

export function SuggestionCard({ suggestion, onClick, disabled = false }: SuggestionCardProps) {
  const classes =
    "group w-full rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm shadow-slate-200/50 transition hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-md hover:shadow-slate-200/70";

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ${typeStyles[suggestion.type]}`}
        >
          {suggestion.type.replace("_", " ")}
        </span>
      </div>
      <h3 className="mt-3 text-sm font-semibold leading-6 text-ink group-hover:text-sky-800">
        {suggestion.title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-muted">{suggestion.preview}</p>
    </>
  );

  if (!onClick) {
    return <article className={classes}>{content}</article>;
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    onClick(suggestion);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={`${classes} disabled:translate-y-0 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none`}
    >
      {content}
    </button>
  );
}
