"use client";

import { useCallback, useRef, useState } from "react";

import { getNetworkAwareMessage, notifyError } from "@/lib/errors";
import type { AudioChunk } from "@/hooks/useAudioRecorder";
import { useSessionStore } from "@/store/useSessionStore";
import type { TranscriptChunk } from "@/types";

interface TranscriptionResponse {
  text: string;
  timestamp: number;
}

interface TranscriptionErrorResponse {
  error?: string;
}

export interface TranscriptionResult {
  status: "success" | "empty" | "error";
  chunk?: TranscriptChunk;
}

interface UseTranscriptionResult {
  error: string | null;
  transcribeChunk: (chunk: AudioChunk) => Promise<TranscriptionResult>;
}

export function useTranscription(): UseTranscriptionResult {
  const apiKey = useSessionStore((state) => state.apiKey);
  const addTranscriptChunk = useSessionStore((state) => state.addTranscriptChunk);
  const setIsTranscribing = useSessionStore((state) => state.setIsTranscribing);
  const isOffline = useSessionStore((state) => state.isOffline);

  const [error, setError] = useState<string | null>(null);
  const activeRequestsRef = useRef(0);

  const transcribeChunk = useCallback(
    async (chunk: AudioChunk): Promise<TranscriptionResult> => {
      if (!apiKey.trim()) {
        const message = "Invalid API key. Check Settings and try again.";
        setError(message);
        notifyError(message);
        return { status: "error" };
      }

      if (isOffline) {
        const message = "You are offline. Reconnect before transcribing audio.";
        setError(message);
        notifyError(message);
        return { status: "error" };
      }

      const filename = `audio-${chunk.timestamp}.${chunk.extension}`;
      const formData = new FormData();
      formData.append("file", chunk.blob, filename);

      activeRequestsRef.current += 1;
      setIsTranscribing(true);
      setError(null);

      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
          },
          body: formData,
        });

        if (!response.ok) {
          let message = getTranscriptionFailureMessage(response.status);
          try {
            const errorPayload = (await response.json()) as TranscriptionErrorResponse;
            if (errorPayload.error) message = errorPayload.error;
          } catch {
            // Response was not JSON, for example a framework error page.
          }
          throw new Error(message);
        }

        const payload = (await response.json()) as TranscriptionResponse;
        const text = payload.text.trim();
        if (!text) {
          return { status: "empty" };
        }

        const transcriptChunk: TranscriptChunk = {
          id: crypto.randomUUID(),
          text,
          timestamp: payload.timestamp,
        };

        addTranscriptChunk(transcriptChunk);
        return { status: "success", chunk: transcriptChunk };
      } catch (caughtError) {
        const message = getNetworkAwareMessage(
          caughtError,
          "Transcription failed. Please try again.",
        );
        setError(message);
        notifyError(message);
        return { status: "error" };
      } finally {
        activeRequestsRef.current -= 1;
        if (activeRequestsRef.current <= 0) {
          setIsTranscribing(false);
          activeRequestsRef.current = 0;
        }
      }
    },
    [addTranscriptChunk, apiKey, isOffline, setIsTranscribing],
  );

  return {
    error,
    transcribeChunk,
  };
}

function getTranscriptionFailureMessage(status: number) {
  if (status === 401) {
    return "Invalid API key. Check Settings and try again.";
  }

  if (status === 429) {
    return "Groq rate limited transcription. Please wait a moment and try again.";
  }

  if (status >= 500) {
    return "Transcription service had a temporary issue. Please try again in a moment.";
  }

  return `Transcription failed (${status}).`;
}
