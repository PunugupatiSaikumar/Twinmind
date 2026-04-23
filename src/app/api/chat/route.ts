import { APIError } from "groq-sdk";
import { NextResponse } from "next/server";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";

import { CHAT_MODEL } from "@/lib/constants";
import { createGroqClient } from "@/lib/groq";

interface ChatRequestMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  messages: ChatRequestMessage[];
  transcript: string;
  systemPrompt: string;
  contextWindow: number;
}

interface ChatErrorResponse {
  error: string;
}

export async function POST(request: Request) {
  const apiKey = request.headers.get("x-api-key")?.trim();

  if (!apiKey) {
    return NextResponse.json<ChatErrorResponse>(
      { error: "Missing Groq API key." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Partial<ChatRequest>;
    const systemPrompt = typeof body.systemPrompt === "string" ? body.systemPrompt.trim() : "";
    const transcript = typeof body.transcript === "string" ? body.transcript.trim() : "";
    const contextWindow =
      typeof body.contextWindow === "number" && Number.isFinite(body.contextWindow)
        ? body.contextWindow
        : 0;
    const messages = Array.isArray(body.messages) ? body.messages.filter(isChatRequestMessage) : [];

    if (!systemPrompt) {
      return NextResponse.json<ChatErrorResponse>(
        { error: "Chat prompt is required." },
        { status: 400 },
      );
    }

    if (contextWindow < 1) {
      return NextResponse.json<ChatErrorResponse>(
        { error: "Chat context window must be greater than zero." },
        { status: 400 },
      );
    }

    if (messages.length === 0) {
      return NextResponse.json<ChatErrorResponse>(
        { error: "At least one chat message is required." },
        { status: 400 },
      );
    }

    const recentTranscript = transcript.slice(-contextWindow).trim();
    const groq = createGroqClient(apiKey);
    const chatMessages: ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "system",
        content: recentTranscript
          ? [
              "Use the transcript below as your primary factual context.",
              "If the transcript is incomplete, say so clearly rather than inventing details.",
              "",
              "RECENT TRANSCRIPT",
              recentTranscript,
            ].join("\n")
          : "No transcript context is available yet. Answer the user directly and acknowledge missing transcript context when relevant.",
      },
      ...messages,
    ];

    const stream = await groq.chat.completions.create({
      model: CHAT_MODEL,
      messages: chatMessages,
      stream: true,
      temperature: 0.35,
    });

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const token = chunk.choices[0]?.delta?.content;
            if (!token) {
              continue;
            }

            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "token", token })}\n\n`));
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`));
          controller.close();
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "The chat stream was interrupted. Please try again.";
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "error", error: message })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (error instanceof APIError) {
      const messageByStatus: Record<number, string> = {
        401: "Your Groq API key was rejected. Check Settings and try again.",
        429: "Groq rate limited the chat request. Please wait a moment and try again.",
      };

      return NextResponse.json<ChatErrorResponse>(
        {
          error:
            messageByStatus[error.status ?? 500] ??
            "Chat failed on the server. Please try again.",
        },
        { status: error.status ?? 500 },
      );
    }

    return NextResponse.json<ChatErrorResponse>(
      { error: "Unexpected chat error. Please try again." },
      { status: 500 },
    );
  }
}

function isChatRequestMessage(value: unknown): value is ChatRequestMessage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string" &&
    candidate.content.trim().length > 0
  );
}
