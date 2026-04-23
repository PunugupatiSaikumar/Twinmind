import type { ChatMessage as ChatMessageType } from "@/types";

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <article
        className={[
          "max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-6 shadow-sm",
          isUser
            ? "rounded-br-lg bg-ink text-white shadow-slate-300/50"
            : "rounded-bl-lg border border-slate-100 bg-slate-50 text-ink shadow-slate-200/50",
          message.isError ? "ring-1 ring-rose-300" : "",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isUser ? "text-slate-300" : "text-sky-700"}`}>
            {isUser ? (message.source === "suggestion_click" ? "Suggestion" : "You") : "Assistant"}
          </p>
          <time className={`font-mono text-[10px] ${isUser ? "text-slate-300" : "text-muted"}`}>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </div>

        {message.content ? (
          <p className="mt-2 whitespace-pre-wrap">{message.content}</p>
        ) : message.isStreaming ? (
          <div className="mt-3 flex items-center gap-2 text-muted">
            <span className="text-xs font-medium">Thinking</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
            </span>
          </div>
        ) : null}
      </article>
    </div>
  );
}
