"use client";

import type { MouseEvent } from "react";

interface MicButtonProps {
  isRecording: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function MicButton({ isRecording, disabled, onClick }: MicButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    onClick();
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={[
        "group relative flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition focus:outline-none focus:ring-4 focus:ring-sky-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none",
        isRecording
          ? "bg-rose-500 text-white shadow-rose-200 hover:bg-rose-600"
          : "bg-ink text-white shadow-slate-300 hover:-translate-y-0.5 hover:bg-slate-800",
      ].join(" ")}
      aria-label={isRecording ? "Stop recording" : "Start recording"}
    >
      {isRecording ? (
        <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-25" />
      ) : null}

      {isRecording ? (
        <span className="relative z-10 block h-5 w-5 rounded-sm bg-white" />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="relative z-10 h-7 w-7 text-white"
        >
          <path d="M12 1a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0V5a4 4 0 0 0-4-4Z" />
          <path d="M6 10a1 1 0 0 0-2 0 8 8 0 0 0 7 7.93V21H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.07A8 8 0 0 0 20 10a1 1 0 1 0-2 0 6 6 0 0 1-12 0Z" />
        </svg>
      )}
    </button>
  );
}
