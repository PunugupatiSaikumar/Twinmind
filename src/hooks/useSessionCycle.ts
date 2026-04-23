"use client";

import { useCallback, useMemo, useRef } from "react";

import { notifyError } from "@/lib/errors";
import { type AudioChunk, useAudioRecorder } from "@/hooks/useAudioRecorder";
import { useSuggestions } from "@/hooks/useSuggestions";
import { useTranscription } from "@/hooks/useTranscription";
import { useSessionStore } from "@/store/useSessionStore";

interface UseSessionCycleResult {
  canManualRefresh: boolean;
  isRecording: boolean;
  isSupported: boolean;
  recorderError: string | null;
  transcriptionError: string | null;
  suggestionsError: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  refreshSession: () => Promise<void>;
}

export function useSessionCycle(): UseSessionCycleResult {
  const apiKey = useSessionStore((state) => state.apiKey);
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const isOffline = useSessionStore((state) => state.isOffline);

  const pipelineRef = useRef<Promise<void>>(Promise.resolve());

  const { error: transcriptionError, transcribeChunk } = useTranscription();
  const {
    error: suggestionsError,
    canRefresh: canRefreshSuggestions,
    refreshSuggestions,
  } = useSuggestions();

  const enqueuePipelineTask = useCallback((task: () => Promise<void>) => {
    const nextTask = pipelineRef.current.then(task, task);
    pipelineRef.current = nextTask.catch(() => {
      // errors are handled in the child hooks; keep the queue alive
    });
    return nextTask;
  }, []);

  const handleChunkReady = useCallback(
    async (chunk: AudioChunk) => {
      await enqueuePipelineTask(async () => {
        const transcriptionResult = await transcribeChunk(chunk);
        if (transcriptionResult.status === "success") {
          await refreshSuggestions();
        }
      });
    },
    [enqueuePipelineTask, refreshSuggestions, transcribeChunk],
  );

  const {
    error: recorderError,
    flushRecording,
    isRecording,
    isSupported,
    startRecording,
    stopRecording,
  } = useAudioRecorder({
    onChunkReady: handleChunkReady,
  });

  const waitForPipelineIdle = useCallback(async () => {
    await pipelineRef.current;
  }, []);

  const refreshSession = useCallback(async () => {
    if (isOffline) {
      notifyError("You are offline. Reconnect before refreshing the session.");
      return;
    }

    const transcriptCountBeforeRefresh = useSessionStore.getState().transcriptChunks.length;

    if (isRecording) {
      const flushed = await flushRecording();
      await waitForPipelineIdle();

      if (!flushed) {
        await refreshSuggestions();
        return;
      }

      const transcriptCountAfterRefresh = useSessionStore.getState().transcriptChunks.length;
      if (transcriptCountAfterRefresh === transcriptCountBeforeRefresh) {
        await refreshSuggestions();
      }

      return;
    }

    await refreshSuggestions();
  }, [flushRecording, isOffline, isRecording, refreshSuggestions, waitForPipelineIdle]);

  const canManualRefresh = useMemo(() => {
    return Boolean(apiKey.trim()) && hasHydrated && !isOffline && (isRecording || canRefreshSuggestions);
  }, [apiKey, canRefreshSuggestions, hasHydrated, isOffline, isRecording]);

  return {
    canManualRefresh,
    isRecording,
    isSupported,
    recorderError,
    transcriptionError,
    suggestionsError,
    startRecording,
    stopRecording,
    refreshSession,
  };
}
