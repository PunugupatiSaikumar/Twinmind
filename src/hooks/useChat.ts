"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getNetworkAwareMessage, notifyError } from "@/lib/errors";
import { useSessionStore } from "@/store/useSessionStore";
import type { ChatMessageSource, Suggestion } from "@/types";

interface ChatRequestMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  messages: ChatRequestMessage[];
  transcript: string;
  systemPrompt: string;
  contextWindow: number;
}

interface ChatErrorResponse {
  error?: string;
}

interface StreamEvent {
  type: "token" | "done" | "error";
  token?: string;
  error?: string;
}

interface UseChatResult {
  error: string | null;
  sendTypedMessage: (content: string) => Promise<void>;
  sendSuggestionMessage: (suggestion: Suggestion) => Promise<void>;
}

export function useChat(): UseChatResult {
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async ({ content, source }: { content: string; source: ChatMessageSource }) => {
      const trimmedContent = content.trim();
      if (!trimmedContent) {
        return;
      }

      const state = useSessionStore.getState();

      if (state.isChatStreaming) {
        return;
      }

      if (!state.apiKey.trim()) {
        const message = "Invalid API key. Check Settings and try again.";
        setError(message);
        notifyError(message);
        return;
      }

      if (state.isOffline) {
        const message = "You are offline. Reconnect before sending chat messages.";
        setError(message);
        notifyError(message);
        return;
      }

      const recentTranscript = state.transcriptChunks
        .map((chunk) => chunk.text.trim())
        .filter(Boolean)
        .join("\n\n")
        .slice(-state.chatContextWindow)
        .trim();

      const userMessageId = crypto.randomUUID();
      const assistantMessageId = crypto.randomUUID();
      const prompt = source === "suggestion_click" ? state.detailPrompt : state.chatPrompt;

      state.addChatMessage({
        id: userMessageId,
        role: "user",
        content: trimmedContent,
        createdAt: Date.now(),
        source,
      });

      state.addChatMessage({
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        source: "assistant",
        isStreaming: true,
      });

      const requestBody: ChatRequest = {
        transcript: recentTranscript,
        systemPrompt: prompt,
        contextWindow: state.chatContextWindow,
        messages: [...useSessionStore.getState().chatMessages]
          .filter((message) => message.content.trim().length > 0)
          .map((message) => ({
            role: message.role,
            content: message.content,
          })),
      };

      setError(null);
      state.setIsChatStreaming(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": state.apiKey,
          },
          body: JSON.stringify(requestBody),
          signal: abortController.signal,
        });

        if (!response.ok) {
          let message = `Chat failed (${response.status}).`;
          try {
            const payload = (await response.json()) as ChatErrorResponse;
            if (payload.error) {
              message = payload.error;
            }
          } catch {
            // Non-JSON error response; keep fallback message.
          }
          throw new Error(message);
        }

        if (!response.body) {
          throw new Error("The chat stream did not return a readable body.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";

          for (const eventChunk of events) {
            const dataLine = eventChunk
              .split("\n")
              .find((line) => line.startsWith("data: "));

            if (!dataLine) {
              continue;
            }

            const payload = JSON.parse(dataLine.slice(6)) as StreamEvent;

            if (payload.type === "token" && payload.token) {
              useSessionStore
                .getState()
                .appendChatMessageContent(assistantMessageId, payload.token);
              continue;
            }

            if (payload.type === "error") {
              throw new Error(payload.error ?? "The chat stream was interrupted.");
            }
          }
        }

        useSessionStore.getState().updateChatMessage(assistantMessageId, {
          isStreaming: false,
        });
      } catch (caughtError) {
        const message = getNetworkAwareMessage(caughtError, "Chat failed. Please try again.");
        setError(message);
        notifyError(message);

        const currentAssistant = useSessionStore
          .getState()
          .chatMessages.find((message) => message.id === assistantMessageId);

        if (currentAssistant?.content.trim()) {
          useSessionStore.getState().updateChatMessage(assistantMessageId, {
            isStreaming: false,
            isError: true,
          });
        } else {
          useSessionStore.getState().updateChatMessage(assistantMessageId, {
            content: "Sorry, the response was interrupted. Please try again.",
            isStreaming: false,
            isError: true,
          });
        }
      } finally {
        abortControllerRef.current = null;
        useSessionStore.getState().setIsChatStreaming(false);
      }
    },
    [],
  );

  const sendTypedMessage = useCallback(
    async (content: string) => {
      await sendMessage({ content, source: "typed_question" });
    },
    [sendMessage],
  );

  const sendSuggestionMessage = useCallback(
    async (suggestion: Suggestion) => {
      const content = `${suggestion.title}\n${suggestion.preview}`;
      await sendMessage({ content, source: "suggestion_click" });
    },
    [sendMessage],
  );

  return useMemo(
    () => ({
      error,
      sendTypedMessage,
      sendSuggestionMessage,
    }),
    [error, sendSuggestionMessage, sendTypedMessage],
  );
}
