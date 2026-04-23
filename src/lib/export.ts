import type {
  ChatMessage,
  SessionSettings,
  SuggestionBatch,
  TranscriptChunk,
} from "@/types";

interface SessionExportInput {
  settings: SessionSettings;
  transcriptChunks: TranscriptChunk[];
  suggestionBatches: SuggestionBatch[];
  chatMessages: ChatMessage[];
}

interface SessionExportMetadata {
  exportedAt: string;
  sessionStartedAt: string | null;
  sessionEndedAt: string | null;
  sessionDurationMs: number | null;
  transcriptChunkCount: number;
  suggestionBatchCount: number;
  suggestionCount: number;
  chatMessageCount: number;
}

export interface SessionExportData {
  metadata: SessionExportMetadata;
  settings: SessionSettings;
  transcript: Array<{
    id: string;
    text: string;
    timestamp: string;
    timestampMs: number;
  }>;
  suggestions: Array<{
    id: string;
    createdAt: string;
    createdAtMs: number;
    suggestions: Array<{
      id: string;
      type: string;
      title: string;
      preview: string;
      timestamp: string;
      timestampMs: number;
    }>;
  }>;
  chat: Array<{
    id: string;
    role: ChatMessage["role"];
    source: ChatMessage["source"];
    content: string;
    createdAt: string;
    createdAtMs: number;
    isStreaming: boolean;
    isError: boolean;
  }>;
}

export function buildSessionExportData({
  settings,
  transcriptChunks,
  suggestionBatches,
  chatMessages,
}: SessionExportInput): SessionExportData {
  const exportedAtMs = Date.now();
  const allTimestamps = collectSessionTimestamps({
    transcriptChunks,
    suggestionBatches,
    chatMessages,
  });

  const sessionStartedAtMs = allTimestamps.length > 0 ? Math.min(...allTimestamps) : null;
  const sessionEndedAtMs = allTimestamps.length > 0 ? Math.max(...allTimestamps) : null;
  const sessionDurationMs =
    sessionStartedAtMs !== null && sessionEndedAtMs !== null
      ? sessionEndedAtMs - sessionStartedAtMs
      : null;

  return {
    metadata: {
      exportedAt: new Date(exportedAtMs).toISOString(),
      sessionStartedAt:
        sessionStartedAtMs === null ? null : new Date(sessionStartedAtMs).toISOString(),
      sessionEndedAt:
        sessionEndedAtMs === null ? null : new Date(sessionEndedAtMs).toISOString(),
      sessionDurationMs,
      transcriptChunkCount: transcriptChunks.length,
      suggestionBatchCount: suggestionBatches.length,
      suggestionCount: suggestionBatches.reduce(
        (count, batch) => count + batch.suggestions.length,
        0,
      ),
      chatMessageCount: chatMessages.length,
    },
    settings: {
      ...settings,
    },
    transcript: transcriptChunks.map((chunk) => ({
      id: chunk.id,
      text: chunk.text,
      timestamp: new Date(chunk.timestamp).toISOString(),
      timestampMs: chunk.timestamp,
    })),
    suggestions: [...suggestionBatches]
      .sort((left, right) => left.createdAt - right.createdAt)
      .map((batch) => ({
        id: batch.id,
        createdAt: new Date(batch.createdAt).toISOString(),
        createdAtMs: batch.createdAt,
        suggestions: batch.suggestions.map((suggestion) => ({
          id: suggestion.id,
          type: suggestion.type,
          title: suggestion.title,
          preview: suggestion.preview,
          timestamp: new Date(batch.createdAt).toISOString(),
          timestampMs: batch.createdAt,
        })),
      })),
    chat: chatMessages.map((message) => ({
      id: message.id,
      role: message.role,
      source: message.source,
      content: message.content,
      createdAt: new Date(message.createdAt).toISOString(),
      createdAtMs: message.createdAt,
      isStreaming: Boolean(message.isStreaming),
      isError: Boolean(message.isError),
    })),
  };
}

export function downloadSessionExport(data: SessionExportData) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const timestamp = formatFilenameTimestamp(new Date());

  link.href = url;
  link.download = `twinmind-session-${timestamp}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

function collectSessionTimestamps({
  transcriptChunks,
  suggestionBatches,
  chatMessages,
}: Omit<SessionExportInput, "settings">) {
  return [
    ...transcriptChunks.map((chunk) => chunk.timestamp),
    ...suggestionBatches.map((batch) => batch.createdAt),
    ...chatMessages.map((message) => message.createdAt),
  ];
}

function formatFilenameTimestamp(date: Date) {
  const iso = date.toISOString();
  return iso.replace(/[:]/g, "-").replace(/\.\d{3}Z$/, "Z");
}
