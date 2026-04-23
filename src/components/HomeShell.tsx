"use client";

import { useMemo, useState } from "react";

import { ChatPanel } from "@/components/ChatPanel";
import { Header } from "@/components/Header";
import { SettingsModal } from "@/components/SettingsModal";
import { StatusBanner } from "@/components/StatusBanner";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { ToastViewport } from "@/components/ToastViewport";
import { TranscriptPanel } from "@/components/TranscriptPanel";
import { useChat } from "@/hooks/useChat";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSessionCycle } from "@/hooks/useSessionCycle";
import { useSessionStore } from "@/store/useSessionStore";

export function HomeShell() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const apiKey = useSessionStore((state) => state.apiKey);
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const isChatStreaming = useSessionStore((state) => state.isChatStreaming);
  const isOffline = useSessionStore((state) => state.isOffline);
  const { error: chatError, sendSuggestionMessage, sendTypedMessage } = useChat();
  const {
    canManualRefresh,
    isRecording,
    isSupported,
    recorderError,
    refreshSession,
    startRecording,
    stopRecording,
    suggestionsError,
    transcriptionError,
  } = useSessionCycle();

  useOnlineStatus();

  const isApiKeyMissing = hasHydrated ? apiKey.trim().length === 0 : false;

  const transcriptError = useMemo(() => {
    return recorderError ?? transcriptionError;
  }, [recorderError, transcriptionError]);

  const handleToggleRecording = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    await startRecording();
  };

  return (
    <>
      <main className="min-h-screen px-3 py-4 text-ink sm:px-6 sm:py-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 sm:gap-6">
          <Header onOpenSettings={() => setIsSettingsOpen(true)} />

          {isApiKeyMissing ? (
            <section className="rounded-3xl border border-amber-200 bg-amber-50/95 px-5 py-4 shadow-sm shadow-amber-100/60 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">
                Action needed
              </p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-3xl text-sm leading-6 text-amber-900">
                  Paste your Groq API key in Settings to get started. Recording controls stay
                  disabled until a key is saved.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="rounded-full bg-amber-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-800 active:translate-y-0"
                >
                  Open settings
                </button>
              </div>
            </section>
          ) : null}

          <StatusBanner isOffline={isOffline} />

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-3 xl:items-stretch">
            <TranscriptPanel
              error={transcriptError}
              isRecording={isRecording}
              isSupported={isSupported}
              onToggleRecording={handleToggleRecording}
            />
            <SuggestionsPanel
              error={suggestionsError}
              onRefresh={refreshSession}
              canRefresh={canManualRefresh}
              onSuggestionClick={(suggestion) => void sendSuggestionMessage(suggestion)}
              disableSuggestionClick={isChatStreaming || isOffline}
            />
            <ChatPanel error={chatError} onSendMessage={sendTypedMessage} />
          </section>
        </div>
      </main>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <ToastViewport />
    </>
  );
}
