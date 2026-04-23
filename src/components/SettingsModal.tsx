"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useShallow } from "zustand/react/shallow";

import { defaultSettings, useSessionStore } from "@/store/useSessionStore";
import type { SessionSettings } from "@/types";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const numberFields: Array<{
  key: keyof Pick<
    SessionSettings,
    "suggestionsContextWindow" | "detailContextWindow" | "chatContextWindow"
  >;
  label: string;
}> = [
  { key: "suggestionsContextWindow", label: "Suggestions context window" },
  { key: "detailContextWindow", label: "Detailed answer context window" },
  { key: "chatContextWindow", label: "Chat context window" },
];

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const settings = useSessionStore(
    useShallow((state) => ({
      apiKey: state.apiKey,
      suggestionsPrompt: state.suggestionsPrompt,
      detailPrompt: state.detailPrompt,
      chatPrompt: state.chatPrompt,
      suggestionsContextWindow: state.suggestionsContextWindow,
      detailContextWindow: state.detailContextWindow,
      chatContextWindow: state.chatContextWindow,
    })),
  );
  const updateSettings = useSessionStore((state) => state.updateSettings);
  const resetSettingsToDefaults = useSessionStore((state) => state.resetSettingsToDefaults);

  const [draft, setDraft] = useState<SessionSettings>(settings);
  const [showApiKey, setShowApiKey] = useState(false);

  const prevIsOpen = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !prevIsOpen.current) {
      setDraft(settings);
    }
    prevIsOpen.current = isOpen;
  }, [isOpen, settings]);

  if (!isOpen) {
    return null;
  }

  const updateDraft = <K extends keyof SessionSettings>(key: K, value: SessionSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSave = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    updateSettings({
      ...draft,
      apiKey: draft.apiKey.trim(),
      suggestionsContextWindow: Math.max(1, draft.suggestionsContextWindow),
      detailContextWindow: Math.max(1, draft.detailContextWindow),
      chatContextWindow: Math.max(1, draft.chatContextWindow),
    });
    onClose();
  };

  const handleReset = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    resetSettingsToDefaults();
    setDraft(defaultSettings);
  };

  const handleClose = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    onClose();
  };

  const handleToggleApiKey = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setShowApiKey((current) => !current);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-border bg-panel p-6 shadow-2xl shadow-slate-900/15 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
              Settings
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">Groq Configuration</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Add your API key and tune the default prompts and context windows used by
              later phases.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-border px-3 py-2 text-sm font-medium text-muted transition hover:border-slate-300 hover:text-ink"
          >
            Close
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <section className="space-y-3">
            <label className="block text-sm font-semibold text-ink" htmlFor="api-key">
              Groq API key
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="api-key"
                type={showApiKey ? "text" : "password"}
                value={draft.apiKey}
                onChange={(event) => updateDraft("apiKey", event.target.value)}
                placeholder="gsk_..."
                className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
              <button
                type="button"
                onClick={handleToggleApiKey}
                className="rounded-2xl border border-border px-4 py-3 text-sm font-medium text-ink transition hover:border-slate-300 hover:bg-slate-50"
              >
                {showApiKey ? "Hide" : "Show"}
              </button>
            </div>
          </section>

          <section className="grid gap-6">
            <PromptField
              id="suggestions-prompt"
              label="Live suggestions prompt"
              value={draft.suggestionsPrompt}
              onChange={(value) => updateDraft("suggestionsPrompt", value)}
            />
            <PromptField
              id="detail-prompt"
              label="Detailed answer prompt"
              value={draft.detailPrompt}
              onChange={(value) => updateDraft("detailPrompt", value)}
            />
            <PromptField
              id="chat-prompt"
              label="Chat prompt"
              value={draft.chatPrompt}
              onChange={(value) => updateDraft("chatPrompt", value)}
            />
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            {numberFields.map((field) => (
              <label key={field.key} className="block text-sm font-semibold text-ink">
                <span>{field.label}</span>
                <input
                  type="number"
                  min={1}
                  value={draft[field.key]}
                  onChange={(event) =>
                    updateDraft(field.key, Number.parseInt(event.target.value, 10) || 0)
                  }
                  className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm font-medium text-ink outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
            ))}
          </section>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-border px-4 py-3 text-sm font-medium text-ink transition hover:border-slate-300 hover:bg-slate-50"
          >
            Reset to defaults
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-2xl border border-border px-4 py-3 text-sm font-medium text-ink transition hover:border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Save settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PromptFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function PromptField({ id, label, value, onChange }: PromptFieldProps) {
  return (
    <label className="block text-sm font-semibold text-ink" htmlFor={id}>
      <span>{label}</span>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={6}
        className="mt-2 w-full rounded-3xl border border-border bg-white px-4 py-3 text-sm leading-6 text-ink outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
      />
    </label>
  );
}
