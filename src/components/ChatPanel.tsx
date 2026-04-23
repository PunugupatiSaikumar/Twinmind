"use client";

import { useMemo, useState } from "react";

import { ChatMessage } from "@/components/ChatMessage";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { useSessionStore } from "@/store/useSessionStore";

interface ChatPanelProps {
  error: string | null;
  onSendMessage: (content: string) => Promise<void>;
}

export function ChatPanel({ error, onSendMessage }: ChatPanelProps) {
  const [draft, setDraft] = useState("");

  const chatMessages = useSessionStore((state) => state.chatMessages);
  const isChatStreaming = useSessionStore((state) => state.isChatStreaming);
  const isOffline = useSessionStore((state) => state.isOffline);

  const autoScrollDependency = useMemo(() => {
    const lastMessage = chatMessages.at(-1);
    return `${chatMessages.length}:${lastMessage?.content.length ?? 0}:${isChatStreaming ? 1 : 0}`;
  }, [chatMessages, isChatStreaming]);

  const scrollRef = useAutoScroll<HTMLDivElement>(autoScrollDependency);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextMessage = draft.trim();
    if (!nextMessage || isChatStreaming || isOffline) {
      return;
    }

    setDraft("");
    await onSendMessage(nextMessage);
  };

  return (
    <article className="flex min-h-[520px] flex-col rounded-[1.75rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-slate-200/70 backdrop-blur xl:min-h-[calc(100vh-12rem)]">
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Explore</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">Chat</h2>
          <p className="mt-1 text-xs text-muted">Ask follow-ups grounded in the session</p>
        </div>
        {isChatStreaming ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
            Streaming
          </span>
        ) : null}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 pr-1">
        {chatMessages.length === 0 ? (
          <div className="flex h-full min-h-[280px] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <div>
              <p className="text-sm font-semibold text-ink">No chat yet</p>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                Ask a question or click a suggestion to start a continuous chat session.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <form className="mt-4 border-t border-border pt-4" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-input">
          Ask a question
        </label>
        <div className="flex gap-3">
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={isOffline ? "Reconnect to continue chatting..." : "Ask a follow-up question..."}
            disabled={isChatStreaming || isOffline}
            className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm text-ink shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={isChatStreaming || isOffline || draft.trim().length === 0}
            className="rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 active:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            Send
          </button>
        </div>
      </form>
    </article>
  );
}
