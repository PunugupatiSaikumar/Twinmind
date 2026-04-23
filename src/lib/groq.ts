import Groq from "groq-sdk";

export function createGroqClient(apiKey: string) {
  if (!apiKey.trim()) {
    throw new Error("A Groq API key is required to create a client.");
  }

  return new Groq({
    apiKey,
    dangerouslyAllowBrowser: false,
  });
}
