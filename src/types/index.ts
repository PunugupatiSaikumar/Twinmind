/** A transcript segment captured from the live session. */
export interface TranscriptChunk {
  id: string;
  text: string;
  timestamp: number;
}

export type SuggestionType =
  | "ANSWER"
  | "QUESTION"
  | "TALKING_POINT"
  | "FACT_CHECK"
  | "INSIGHT";

/** A single suggestion surfaced to the user. */
export interface Suggestion {
  id: string;
  type: SuggestionType;
  title: string;
  preview: string;
}

/** A timestamped group of suggestions generated from the same context window. */
export interface SuggestionBatch {
  id: string;
  createdAt: number;
  suggestions: Suggestion[];
}

export type ChatRole = "user" | "assistant";
export type ChatMessageSource = "typed_question" | "suggestion_click" | "assistant";

/** A chat message shown in the right-hand panel. */
export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
  source: ChatMessageSource;
  isStreaming?: boolean;
  isError?: boolean;
}

/** User-configurable settings that should survive reloads. */
export interface SessionSettings {
  apiKey: string;
  suggestionsPrompt: string;
  detailPrompt: string;
  chatPrompt: string;
  suggestionsContextWindow: number;
  detailContextWindow: number;
  chatContextWindow: number;
}
