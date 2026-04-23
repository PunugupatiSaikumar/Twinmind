import { APIError } from "groq-sdk";
import { NextResponse } from "next/server";

import { SUGGESTIONS_MODEL } from "@/lib/constants";
import { createGroqClient } from "@/lib/groq";
import type { SuggestionType } from "@/types";

const ALLOWED_SUGGESTION_TYPES = [
  "ANSWER",
  "QUESTION",
  "TALKING_POINT",
  "FACT_CHECK",
  "INSIGHT",
] as const satisfies SuggestionType[];

interface SuggestionsRequest {
  transcript: string;
  previousSuggestions: PreviousSuggestion[];
  systemPrompt: string;
  contextWindow: number;
}

interface PreviousSuggestion {
  type: SuggestionType;
  title: string;
  preview: string;
}

interface SuggestionPayload {
  type: SuggestionType;
  title: string;
  preview: string;
}

interface SuggestionsSuccessResponse {
  suggestions: SuggestionPayload[];
  createdAt: number;
}

interface SuggestionsErrorResponse {
  error: string;
}

interface SuggestionsModelResponse {
  suggestions: unknown;
}

export async function POST(request: Request) {
  const apiKey = request.headers.get("x-api-key")?.trim();

  if (!apiKey) {
    return NextResponse.json<SuggestionsErrorResponse>(
      { error: "Missing Groq API key." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Partial<SuggestionsRequest>;
    const transcript = typeof body.transcript === "string" ? body.transcript.trim() : "";
    const systemPrompt = typeof body.systemPrompt === "string" ? body.systemPrompt.trim() : "";
    const contextWindow =
      typeof body.contextWindow === "number" && Number.isFinite(body.contextWindow)
        ? body.contextWindow
        : 0;
    const previousSuggestions = Array.isArray(body.previousSuggestions)
      ? body.previousSuggestions.filter(isPreviousSuggestion)
      : [];

    if (!transcript) {
      return NextResponse.json<SuggestionsErrorResponse>(
        { error: "Transcript context is required to generate suggestions." },
        { status: 400 },
      );
    }

    if (!systemPrompt) {
      return NextResponse.json<SuggestionsErrorResponse>(
        { error: "Suggestions prompt is required." },
        { status: 400 },
      );
    }

    if (contextWindow < 1) {
      return NextResponse.json<SuggestionsErrorResponse>(
        { error: "Suggestions context window must be greater than zero." },
        { status: 400 },
      );
    }

    const groq = createGroqClient(apiKey);
    const normalizedPreviousTitles = new Set(
      previousSuggestions.map((suggestion) => normalizeSuggestionTitle(suggestion.title)),
    );

    let lastValidationError = "Could not generate a valid suggestions payload.";

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const completion = await groq.chat.completions.create({
        model: SUGGESTIONS_MODEL,
        response_format: { type: "json_object" },
        temperature: 0.6,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: buildSuggestionsUserMessage({
              transcript,
              previousSuggestions,
              retryReason: attempt === 0 ? null : lastValidationError,
            }),
          },
        ],
      });

      const rawContent = completion.choices[0]?.message?.content;
      const parsed = parseSuggestionsModelResponse(rawContent);
      const validated = parsed.success
        ? validateSuggestionsPayload(parsed.data.suggestions, normalizedPreviousTitles)
        : { success: false as const, error: parsed.error };

      if (validated.success) {
        return NextResponse.json<SuggestionsSuccessResponse>({
          suggestions: validated.suggestions,
          createdAt: Date.now(),
        });
      }

      lastValidationError = validated.error;
    }

    return NextResponse.json<SuggestionsErrorResponse>(
      { error: "Couldn’t generate valid suggestions right now. Please try again." },
      { status: 502 },
    );
  } catch (error) {
    if (error instanceof APIError) {
      const messageByStatus: Record<number, string> = {
        401: "Your Groq API key was rejected. Check Settings and try again.",
        429: "Groq rate limited the suggestions request. Please wait a moment and try again.",
      };

      return NextResponse.json<SuggestionsErrorResponse>(
        {
          error:
            messageByStatus[error.status ?? 500] ??
            "Suggestions failed on the server. Please try again.",
        },
        { status: error.status ?? 500 },
      );
    }

    return NextResponse.json<SuggestionsErrorResponse>(
      { error: "Unexpected suggestions error. Please try again." },
      { status: 500 },
    );
  }
}

function buildSuggestionsUserMessage({
  transcript,
  previousSuggestions,
  retryReason,
}: {
  transcript: string;
  previousSuggestions: PreviousSuggestion[];
  retryReason: string | null;
}) {
  const previousSuggestionsText = previousSuggestions.length
    ? previousSuggestions
        .map(
          (suggestion) =>
            `- ${suggestion.type} | ${suggestion.title.trim()} | ${suggestion.preview.trim()}`,
        )
        .join("\n")
    : "- None yet";

  const retryText = retryReason
    ? `\n\nRETRY INSTRUCTION\nYour previous response was invalid: ${retryReason}\nReturn only a valid JSON object with exactly 3 suggestions.`
    : "";

  return [
    "Generate exactly 3 suggestions from the recent transcript only.",
    "Make previews useful even before click.",
    "Avoid repeating or lightly rephrasing any previous suggestions.",
    "Output only valid JSON matching { \"suggestions\": [ { \"type\", \"title\", \"preview\" } ] }.",
    "",
    "RECENT TRANSCRIPT",
    transcript,
    "",
    "PREVIOUS SUGGESTIONS",
    previousSuggestionsText,
    retryText,
  ].join("\n");
}

function parseSuggestionsModelResponse(rawContent: string | null | undefined):
  | { success: true; data: SuggestionsModelResponse }
  | { success: false; error: string } {
  if (!rawContent) {
    return { success: false, error: "Model returned an empty response." };
  }

  try {
    const parsed = JSON.parse(rawContent) as SuggestionsModelResponse;
    return { success: true, data: parsed };
  } catch {
    return { success: false, error: "Model returned malformed JSON." };
  }
}

function validateSuggestionsPayload(
  payload: unknown,
  previousTitles: Set<string>,
): { success: true; suggestions: SuggestionPayload[] } | { success: false; error: string } {
  if (!Array.isArray(payload)) {
    return { success: false, error: "Suggestions payload must be an array." };
  }

  if (payload.length !== 3) {
    return { success: false, error: "Suggestions payload must contain exactly 3 suggestions." };
  }

  const seenTitles = new Set<string>();
  const suggestions: SuggestionPayload[] = [];

  for (const entry of payload) {
    if (!isSuggestionCandidate(entry)) {
      return { success: false, error: "Each suggestion must include type, title, and preview." };
    }

    const type = entry.type.trim() as SuggestionType;
    const title = entry.title.trim();
    const preview = entry.preview.trim();

    if (!ALLOWED_SUGGESTION_TYPES.includes(type)) {
      return { success: false, error: `Invalid suggestion type: ${entry.type}` };
    }

    if (!title || !preview) {
      return { success: false, error: "Suggestion title and preview must be non-empty." };
    }

    const normalizedTitle = normalizeSuggestionTitle(title);
    if (seenTitles.has(normalizedTitle)) {
      return { success: false, error: "Suggestions must not repeat titles within the batch." };
    }

    if (previousTitles.has(normalizedTitle)) {
      return {
        success: false,
        error: "Suggestions repeated a recent title from previous batches.",
      };
    }

    seenTitles.add(normalizedTitle);
    suggestions.push({ type, title, preview });
  }

  return { success: true, suggestions };
}

function normalizeSuggestionTitle(title: string) {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function isPreviousSuggestion(value: unknown): value is PreviousSuggestion {
  return isSuggestionCandidate(value) && ALLOWED_SUGGESTION_TYPES.includes(value.type.trim() as SuggestionType);
}

function isSuggestionCandidate(
  value: unknown,
): value is { type: string; title: string; preview: string } {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.type === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.preview === "string"
  );
}
