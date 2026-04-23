"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  DEFAULT_CHAT_CONTEXT_WINDOW,
  DEFAULT_DETAIL_CONTEXT_WINDOW,
  DEFAULT_SUGGESTIONS_CONTEXT_WINDOW,
} from "@/lib/constants";
import {
  DEFAULT_CHAT_PROMPT,
  DEFAULT_DETAIL_PROMPT,
  DEFAULT_SUGGESTIONS_PROMPT,
} from "@/lib/prompts";
import type {
  ChatMessage,
  SessionSettings,
  SuggestionBatch,
  TranscriptChunk,
} from "@/types";

export interface AppNotification {
  id: string;
  kind: "error" | "info";
  message: string;
}

export interface SessionState extends SessionSettings {
  transcriptChunks: TranscriptChunk[];
  suggestionBatches: SuggestionBatch[];
  chatMessages: ChatMessage[];
  notifications: AppNotification[];
  isRecording: boolean;
  isTranscribing: boolean;
  isGeneratingSuggestions: boolean;
  isChatStreaming: boolean;
  isOffline: boolean;
  hasHydrated: boolean;
  addTranscriptChunk: (chunk: TranscriptChunk) => void;
  addSuggestionBatch: (batch: SuggestionBatch) => void;
  addChatMessage: (message: ChatMessage) => void;
  updateChatMessage: (id: string, updates: Partial<ChatMessage>) => void;
  appendChatMessageContent: (id: string, chunk: string) => void;
  addNotification: (message: string, kind?: AppNotification["kind"]) => void;
  dismissNotification: (id: string) => void;
  updateSettings: (settings: Partial<SessionSettings>) => void;
  resetSettingsToDefaults: () => void;
  setHasHydrated: (hasHydrated: boolean) => void;
  setIsTranscribing: (isTranscribing: boolean) => void;
  setIsGeneratingSuggestions: (isGeneratingSuggestions: boolean) => void;
  setIsChatStreaming: (isChatStreaming: boolean) => void;
  setIsOffline: (isOffline: boolean) => void;
}

export const defaultSettings: SessionSettings = {
  apiKey: "",
  suggestionsPrompt: DEFAULT_SUGGESTIONS_PROMPT,
  detailPrompt: DEFAULT_DETAIL_PROMPT,
  chatPrompt: DEFAULT_CHAT_PROMPT,
  suggestionsContextWindow: DEFAULT_SUGGESTIONS_CONTEXT_WINDOW,
  detailContextWindow: DEFAULT_DETAIL_CONTEXT_WINDOW,
  chatContextWindow: DEFAULT_CHAT_CONTEXT_WINDOW,
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      transcriptChunks: [],
      suggestionBatches: [],
      chatMessages: [],
      notifications: [],
      isRecording: false,
      isTranscribing: false,
      isGeneratingSuggestions: false,
      isChatStreaming: false,
      isOffline: false,
      hasHydrated: false,
      addTranscriptChunk: (chunk) =>
        set((state) => ({ transcriptChunks: [...state.transcriptChunks, chunk] })),
      addSuggestionBatch: (batch) =>
        set((state) => ({ suggestionBatches: [batch, ...state.suggestionBatches] })),
      addChatMessage: (message) =>
        set((state) => ({ chatMessages: [...state.chatMessages, message] })),
      updateChatMessage: (id, updates) =>
        set((state) => ({
          chatMessages: state.chatMessages.map((message) =>
            message.id === id ? { ...message, ...updates } : message,
          ),
        })),
      appendChatMessageContent: (id, chunk) =>
        set((state) => ({
          chatMessages: state.chatMessages.map((message) =>
            message.id === id
              ? { ...message, content: `${message.content}${chunk}` }
              : message,
          ),
        })),
      addNotification: (message, kind = "error") =>
        set((state) => ({
          notifications: [
            ...state.notifications,
            { id: crypto.randomUUID(), kind, message },
          ],
        })),
      dismissNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((notification) => notification.id !== id),
        })),
      updateSettings: (settings) => set((state) => ({ ...state, ...settings })),
      resetSettingsToDefaults: () => set(() => ({ ...defaultSettings })),
      setHasHydrated: (hasHydrated) => set(() => ({ hasHydrated })),
      setIsTranscribing: (isTranscribing) => set(() => ({ isTranscribing })),
      setIsGeneratingSuggestions: (isGeneratingSuggestions) =>
        set(() => ({ isGeneratingSuggestions })),
      setIsChatStreaming: (isChatStreaming) => set(() => ({ isChatStreaming })),
      setIsOffline: (isOffline) => set(() => ({ isOffline })),
    }),
    {
      name: "twinmind-session-settings",
      partialize: (state) => ({
        apiKey: state.apiKey,
        suggestionsPrompt: state.suggestionsPrompt,
        detailPrompt: state.detailPrompt,
        chatPrompt: state.chatPrompt,
        suggestionsContextWindow: state.suggestionsContextWindow,
        detailContextWindow: state.detailContextWindow,
        chatContextWindow: state.chatContextWindow,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
