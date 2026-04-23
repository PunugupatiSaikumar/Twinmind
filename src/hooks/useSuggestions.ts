"use client";

import { useCallback, useMemo, useState } from "react";

import { getNetworkAwareMessage, notifyError } from "@/lib/errors";
import { useSessionStore } from "@/store/useSessionStore";
import type { Suggestion, SuggestionType } from "@/types";

interface SuggestionsRequest {
  transcript: string;
  previousSuggestions: Array<{
    type: SuggestionType;
    title: string;
    preview: string;
  }>;
  systemPrompt: string;
  contextWindow: number;
}

interface SuggestionsResponse {
  suggestions: Array<{
    type: SuggestionType;
    title: string;
    preview: string;
  }>;
  createdAt: number;
}

interface SuggestionsErrorResponse {
  error?: string;
}

export interface SuggestionsRefreshResult {
  status: "success" | "skipped" | "error";
}

interface RefreshSuggestionsOptions {
  transcriptOverride?: string;
}

interface UseSuggestionsResult {
  error: string | null;
  canRefresh: boolean;
  refreshSuggestions: (options?: RefreshSuggestionsOptions) => Promise<SuggestionsRefreshResult>;
}

export function useSuggestions(): UseSuggestionsResult {
  const apiKey = useSessionStore((state) => state.apiKey);
  const transcriptChunks = useSessionStore((state) => state.transcriptChunks);
  const suggestionBatches = useSessionStore((state) => state.suggestionBatches);
  const suggestionsPrompt = useSessionStore((state) => state.suggestionsPrompt);
  const suggestionsContextWindow = useSessionStore((state) => state.suggestionsContextWindow);
  const isGeneratingSuggestions = useSessionStore((state) => state.isGeneratingSuggestions);
  const addSuggestionBatch = useSessionStore((state) => state.addSuggestionBatch);
  const setIsGeneratingSuggestions = useSessionStore((state) => state.setIsGeneratingSuggestions);
  const isOffline = useSessionStore((state) => state.isOffline);

  const [error, setError] = useState<string | null>(null);

  const recentTranscript = useMemo(() => {
    const transcript = transcriptChunks
      .map((chunk) => chunk.text.trim())
      .filter(Boolean)
      .join("\n\n");
    return transcript.slice(-suggestionsContextWindow).trim();
  }, [suggestionsContextWindow, transcriptChunks]);

  const previousSuggestions = useMemo(() => {
    return suggestionBatches.slice(0, 2).flatMap((batch) =>
      batch.suggestions.map((suggestion) => ({
        type: suggestion.type,
        title: suggestion.title,
        preview: suggestion.preview,
      })),
    );
  }, [suggestionBatches]);

  const canRefresh = useMemo(() => {
    return Boolean(apiKey.trim()) && Boolean(recentTranscript) && !isGeneratingSuggestions && !isOffline;
  }, [apiKey, isGeneratingSuggestions, isOffline, recentTranscript]);

  const refreshSuggestions = useCallback(
    async (options?: RefreshSuggestionsOptions): Promise<SuggestionsRefreshResult> => {
      if (isGeneratingSuggestions) {
        return { status: "skipped" };
      }

      if (!apiKey.trim()) {
        const message = "Invalid API key. Check Settings and try again.";
        setError(message);
        notifyError(message);
        return { status: "error" };
      }

      if (isOffline) {
        const message = "You are offline. Reconnect before generating suggestions.";
        setError(message);
        notifyError(message);
        return { status: "error" };
      }

      const transcript =
        options?.transcriptOverride?.slice(-suggestionsContextWindow).trim() ?? recentTranscript;

      if (!transcript) {
        setError(null);
        return { status: "skipped" };
      }

      const requestBody: SuggestionsRequest = {
        transcript,
        previousSuggestions,
        systemPrompt: suggestionsPrompt,
        contextWindow: suggestionsContextWindow,
      };

      setError(null);
      setIsGeneratingSuggestions(true);

      try {
        const response = await fetch("/api/suggestions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          let message = `Suggestions failed (${response.status}).`;
          try {
            const payload = (await response.json()) as SuggestionsErrorResponse;
            if (payload.error) {
              message = payload.error;
            }
          } catch {
            // Non-JSON error response; keep fallback message.
          }
          throw new Error(message);
        }

        const payload = (await response.json()) as SuggestionsResponse;
        addSuggestionBatch({
          id: crypto.randomUUID(),
          createdAt: payload.createdAt,
          suggestions: payload.suggestions.map<Suggestion>((suggestion) => ({
            id: crypto.randomUUID(),
            type: suggestion.type,
            title: suggestion.title,
            preview: suggestion.preview,
          })),
        });

        return { status: "success" };
      } catch (caughtError) {
        const message = getNetworkAwareMessage(
          caughtError,
          "Suggestions failed. Please try again.",
        );
        setError(message);
        notifyError(message);
        return { status: "error" };
      } finally {
        setIsGeneratingSuggestions(false);
      }
    },
    [
      addSuggestionBatch,
      apiKey,
      isGeneratingSuggestions,
      isOffline,
      previousSuggestions,
      recentTranscript,
      setIsGeneratingSuggestions,
      suggestionsContextWindow,
      suggestionsPrompt,
    ],
  );

  return {
    error,
    canRefresh,
    refreshSuggestions,
  };
}
