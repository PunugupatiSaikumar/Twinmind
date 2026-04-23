export const CHUNK_INTERVAL_MS = 30_000;

// Phase 11 tuning: slightly larger default context windows improve demo quality
// across interviews, technical discussions, casual conversations, and Q&A while
// still keeping requests focused on recent live context.
export const DEFAULT_SUGGESTIONS_CONTEXT_WINDOW = 5_500;
export const DEFAULT_DETAIL_CONTEXT_WINDOW = 8_000;
export const DEFAULT_CHAT_CONTEXT_WINDOW = 10_000;

export const TRANSCRIPTION_MODEL = "whisper-large-v3";
export const SUGGESTIONS_MODEL = "openai/gpt-oss-120b";
export const CHAT_MODEL = "openai/gpt-oss-120b";
