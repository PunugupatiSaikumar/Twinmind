"use client";

import { useMemo } from "react";

import { MicButton } from "@/components/MicButton";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { useSessionStore } from "@/store/useSessionStore";

interface TranscriptPanelProps {
  error: string | null;
  isRecording: boolean;
  isSupported: boolean;
  onToggleRecording: () => Promise<void>;
}

export function TranscriptPanel({
  error,
  isRecording,
  isSupported,
  onToggleRecording,
}: TranscriptPanelProps) {
  const apiKey = useSessionStore((state) => state.apiKey);
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const transcriptChunks = useSessionStore((state) => state.transcriptChunks);
  const isTranscribing = useSessionStore((state) => state.isTranscribing);

  const scrollDependency = useMemo(() => {
    const lastChunk = transcriptChunks.at(-1);
    return `${transcriptChunks.length}:${lastChunk?.text.length ?? 0}`;
  }, [transcriptChunks]);

  const transcriptScrollRef = useAutoScroll<HTMLDivElement>(scrollDependency);

  const canRecord = hasHydrated && apiKey.trim().length > 0 && isSupported;

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const emptyStateMessage = isRecording
    ? "Listening now. The first transcript chunk will appear after processing."
    : "Start recording to build a live transcript.";

  return (
    <article className="flex min-h-[520px] flex-col overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-slate-200/70 backdrop-blur xl:h-[calc(100vh-12rem)] xl:min-h-0">
      <div className="shrink-0 border-b border-border pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Listen</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">Transcript</h2>
            <p className="mt-1 text-xs text-muted">30-second chunks, newest at bottom</p>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex flex-wrap gap-2 sm:justify-end">
              {isTranscribing ? <StatusPill label="Transcribing" tone="blue" /> : null}
              {isRecording ? <StatusPill label="Recording" tone="red" /> : null}
            </div>
            <MicButton
              isRecording={isRecording}
              disabled={!canRecord}
              onClick={() => void onToggleRecording()}
            />
          </div>
        </div>
      </div>

      <div ref={transcriptScrollRef} className="min-h-0 flex-1 overflow-y-auto py-4 pr-1">
        {transcriptChunks.length === 0 ? (
          <div className="flex h-full min-h-[280px] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <div>
              <p className="text-sm font-semibold text-ink">No transcript yet</p>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted">{emptyStateMessage}</p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {transcriptChunks.map((chunk, index) => (
              <li
                key={chunk.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/90 px-4 py-3 text-sm leading-6 shadow-sm shadow-slate-200/40"
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700">
                    Chunk {index + 1}
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {formatTimestamp(chunk.timestamp)}
                  </span>
                </div>
                <p className="text-ink">{chunk.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error ? (
        <div className="shrink-0 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
    </article>
  );
}

function StatusPill({ label, tone }: { label: string; tone: "blue" | "red" }) {
  const toneClass =
    tone === "red" ? "bg-rose-50 text-rose-600" : "bg-sky-50 text-sky-700";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${toneClass}`}>
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      {label}
    </span>
  );
}
