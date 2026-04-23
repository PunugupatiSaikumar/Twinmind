"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getMicrophoneErrorMessage, notifyError, notifyInfo } from "@/lib/errors";
import { extensionForMime, getSupportedMimeType, isMediaRecorderSupported } from "@/lib/audio";
import { CHUNK_INTERVAL_MS } from "@/lib/constants";

export interface AudioChunk {
  blob: Blob;
  extension: string;
  timestamp: number;
}

interface UseAudioRecorderOptions {
  onChunkReady: (chunk: AudioChunk) => void | Promise<void>;
  onError?: (error: Error) => void;
}

interface UseAudioRecorderResult {
  error: string | null;
  isRecording: boolean;
  isSupported: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  flushRecording: () => Promise<boolean>;
}

export function useAudioRecorder({
  onChunkReady,
  onError,
}: UseAudioRecorderOptions): UseAudioRecorderResult {
  const onChunkReadyRef = useRef(onChunkReady);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunkPartsRef = useRef<BlobPart[]>([]);
  const restartAfterStopRef = useRef(false);
  const shouldReleaseStreamRef = useRef(false);
  const stopTimerRef = useRef<number | null>(null);
  const activeMimeTypeRef = useRef<string | undefined>(undefined);
  const pendingFlushResolverRef = useRef<((emittedChunk: boolean) => void) | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const isSupported = useMemo(() => isMediaRecorderSupported(), []);

  useEffect(() => {
    onChunkReadyRef.current = onChunkReady;
  }, [onChunkReady]);

  const clearStopTimer = useCallback(() => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const resolvePendingFlush = useCallback((emittedChunk: boolean) => {
    const resolver = pendingFlushResolverRef.current;
    pendingFlushResolverRef.current = null;
    resolver?.(emittedChunk);
  }, []);

  const emitBlob = useCallback(async () => {
    const blob = new Blob(chunkPartsRef.current, {
      type: activeMimeTypeRef.current ?? "audio/webm",
    });
    chunkPartsRef.current = [];

    if (blob.size < 1000) {
      notifyInfo("No speech detected in the latest audio chunk.");
      resolvePendingFlush(false);
      return false;
    }

    await onChunkReadyRef.current({
      blob,
      extension: extensionForMime(activeMimeTypeRef.current),
      timestamp: Date.now(),
    });
    resolvePendingFlush(true);
    return true;
  }, [resolvePendingFlush]);

  const scheduleChunkBoundary = useCallback(() => {
    clearStopTimer();
    stopTimerRef.current = window.setTimeout(() => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state !== "recording") {
        return;
      }

      restartAfterStopRef.current = true;
      shouldReleaseStreamRef.current = false;
      recorder.stop();
    }, CHUNK_INTERVAL_MS);
  }, [clearStopTimer]);

  const startRecorder = useCallback(
    (stream: MediaStream, mimeType?: string) => {
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      activeMimeTypeRef.current = recorder.mimeType || mimeType;
      chunkPartsRef.current = [];

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          chunkPartsRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        const nextError = new Error("Recording failed. Please refresh and try again.");
        setError(nextError.message);
        notifyError(nextError.message);
        onError?.(nextError);
        clearStopTimer();
        restartAfterStopRef.current = false;
        shouldReleaseStreamRef.current = true;
        resolvePendingFlush(false);

        if (recorder.state !== "inactive") {
          recorder.stop();
          return;
        }

        releaseStream();
        setIsRecording(false);
      };

      recorder.onstop = async () => {
        const shouldRestart = restartAfterStopRef.current && !shouldReleaseStreamRef.current;

        await emitBlob();
        recorderRef.current = null;
        restartAfterStopRef.current = false;

        if (shouldRestart && streamRef.current) {
          startRecorder(streamRef.current, mimeType);
          return;
        }

        if (shouldReleaseStreamRef.current) {
          releaseStream();
          shouldReleaseStreamRef.current = false;
          setIsRecording(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      scheduleChunkBoundary();
    },
    [clearStopTimer, emitBlob, onError, releaseStream, resolvePendingFlush, scheduleChunkBoundary],
  );

  const startRecording = useCallback(async () => {
    if (!isSupported || isRecording) {
      return;
    }

    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();

      streamRef.current = stream;
      shouldReleaseStreamRef.current = false;
      restartAfterStopRef.current = false;

      startRecorder(stream, mimeType);
    } catch (caughtError) {
      const message = getMicrophoneErrorMessage(caughtError);
      const nextError = new Error(message);
      setError(message);
      notifyError(message);
      onError?.(nextError);
      resolvePendingFlush(false);
      releaseStream();
      setIsRecording(false);
    }
  }, [isRecording, isSupported, onError, releaseStream, resolvePendingFlush, startRecorder]);

  const stopRecording = useCallback(() => {
    clearStopTimer();
    restartAfterStopRef.current = false;
    shouldReleaseStreamRef.current = true;

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      return;
    }

    releaseStream();
    setIsRecording(false);
  }, [clearStopTimer, releaseStream]);

  const flushRecording = useCallback(async () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "recording") {
      return false;
    }

    clearStopTimer();
    restartAfterStopRef.current = true;
    shouldReleaseStreamRef.current = false;

    return new Promise<boolean>((resolve) => {
      pendingFlushResolverRef.current = resolve;
      recorder.stop();
    });
  }, [clearStopTimer]);

  useEffect(() => {
    return () => {
      clearStopTimer();
      restartAfterStopRef.current = false;
      shouldReleaseStreamRef.current = true;
      resolvePendingFlush(false);

      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      } else {
        releaseStream();
      }
    };
  }, [clearStopTimer, releaseStream, resolvePendingFlush]);

  return {
    error,
    isRecording,
    isSupported,
    startRecording,
    stopRecording,
    flushRecording,
  };
}
