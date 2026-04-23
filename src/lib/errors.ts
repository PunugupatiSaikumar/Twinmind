import { useSessionStore } from "@/store/useSessionStore";

export function notifyError(message: string) {
  useSessionStore.getState().addNotification(message, "error");
}

export function notifyInfo(message: string) {
  useSessionStore.getState().addNotification(message, "info");
}

export function getNetworkAwareMessage(error: unknown, fallbackMessage: string) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You are offline. Reconnect to continue.";
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return "The request was interrupted. Please try again.";
  }

  if (error instanceof TypeError) {
    return "Network error. Check your connection and try again.";
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
}

export function getMicrophoneErrorMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "Microphone access was denied. Allow microphone access and try again.";
    }

    if (error.name === "NotFoundError") {
      return "No microphone was found. Connect one and try again.";
    }

    if (error.name === "NotReadableError") {
      return "The microphone is unavailable right now. Close other recording apps and try again.";
    }
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You are offline. Reconnect before starting a live session.";
  }

  return error instanceof Error && error.message.trim()
    ? error.message
    : "Unable to access your microphone.";
}
