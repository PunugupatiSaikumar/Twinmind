import { APIError, toFile } from "groq-sdk";
import { NextResponse } from "next/server";

import { TRANSCRIPTION_MODEL } from "@/lib/constants";
import { createGroqClient } from "@/lib/groq";

export const runtime = "nodejs";

interface TranscriptionSuccessResponse {
  text: string;
  timestamp: number;
}

interface TranscriptionErrorResponse {
  error: string;
}

export async function POST(request: Request) {
  const apiKey = request.headers.get("x-api-key")?.trim();

  if (!apiKey) {
    return NextResponse.json<TranscriptionErrorResponse>(
      { error: "Missing Groq API key." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof Blob)) {
      return NextResponse.json<TranscriptionErrorResponse>(
        { error: "Audio file is required." },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json<TranscriptionErrorResponse>(
        { error: "The recorded audio chunk was empty. Please try speaking again." },
        { status: 400 },
      );
    }

    const audioFile = await toFile(file, getAudioFilename(file), {
      type: file.type || "application/octet-stream",
    });
    const groq = createGroqClient(apiKey);
    const transcription = await groq.audio.transcriptions.create({
      file: audioFile,
      model: TRANSCRIPTION_MODEL,
      response_format: "json",
      temperature: 0,
    });
    const text = typeof transcription.text === "string" ? transcription.text : "";

    return NextResponse.json<TranscriptionSuccessResponse>({
      text,
      timestamp: Date.now(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      const messageByStatus: Record<number, string> = {
        400: "The audio chunk could not be transcribed. Please try again with clearer speech.",
        401: "Your Groq API key was rejected. Check Settings and try again.",
        413: "The recorded audio chunk is too large to transcribe.",
        429: "Groq rate limited the request. Please wait a moment and try again.",
        500: "Groq transcription is temporarily unavailable. Please try again in a moment.",
        502: "Groq transcription is temporarily unavailable. Please try again in a moment.",
        503: "Groq transcription is temporarily unavailable. Please try again in a moment.",
        504: "Groq transcription is temporarily unavailable. Please try again in a moment.",
      };

      return NextResponse.json<TranscriptionErrorResponse>(
        {
          error:
            messageByStatus[error.status ?? 500] ??
            "Transcription failed on the server. Please try again.",
        },
        { status: error.status ?? 500 },
      );
    }

    return NextResponse.json<TranscriptionErrorResponse>(
      { error: "Unexpected transcription error. Please try again." },
      { status: 500 },
    );
  }
}

function getAudioFilename(file: Blob) {
  const name = "name" in file && typeof file.name === "string" ? file.name.trim() : "";
  if (name) {
    return name;
  }

  if (file.type.includes("mp4")) {
    return "audio.mp4";
  }

  if (file.type.includes("ogg")) {
    return "audio.ogg";
  }

  if (file.type.includes("wav")) {
    return "audio.wav";
  }

  return "audio.webm";
}
