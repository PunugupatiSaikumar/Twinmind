# TwinMind Live Suggestions Assignment

A deploy-ready live meeting copilot prototype built for the TwinMind assignment. The app records microphone audio in complete 30-second chunks, transcribes those chunks with Groq Whisper, generates exactly three context-aware live suggestions, supports follow-up chat, and exports the session as readable JSON.

## 1. Project overview

TwinMind is designed for a live evaluation flow:

1. Paste a Groq API key in Settings.
2. Start recording from the Transcript panel.
3. Let the app transcribe 30-second audio chunks.
4. Review automatically generated live suggestions.
5. Click a suggestion for a detailed streamed answer, or ask a typed chat question.
6. Export the full session as JSON when finished.

The core UI is a three-column workspace:

- Transcript: microphone control, recording/transcription state, timestamped transcript chunks.
- Suggestions: newest suggestion batch at the top, with older batches preserved.
- Chat: continuous chat session with streamed assistant responses.

## 2. Tech stack

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS
- Zustand with persisted settings
- Groq SDK
- Browser MediaRecorder API
- Vercel-compatible API routes

No component, modal, form, icon, or data-fetching libraries were added beyond the required stack.

## 3. Local setup

Install dependencies:

```bash
npm install
```

Run locally:

```bash
npm run dev
```

Open the local URL printed by Next.js, usually `http://localhost:3000`.

Build for production:

```bash
npm run build
```

Start the production build locally:

```bash
npm run start
```

Node.js 20 or newer is recommended and declared in `package.json`. This matters because the transcription route uses modern Web File/FormData APIs through the Groq SDK.

## 4. How the Groq API key is handled

The app does not require a server-side Groq environment variable. Evaluators paste their own Groq API key into Settings.

Storage and request behavior:

- The key is stored in browser `localStorage` by the Zustand settings slice.
- The key is sent to local Next.js API routes in the `x-api-key` request header.
- The server routes use the key only to instantiate a Groq client for that request.
- The key is not hardcoded in the repository.
- The key is not exported in session JSON.

This design keeps deployment simple and stateless while avoiding direct browser-to-Groq calls.

## 5. Architecture and data flow

High-level flow:

```text
Browser UI
  -> MediaRecorder creates complete audio blobs
  -> /api/transcribe forwards audio to Groq Whisper
  -> Zustand stores transcript chunks
  -> /api/suggestions receives recent transcript + last 2 suggestion batches
  -> Zustand stores newest suggestion batch at the top
  -> /api/chat streams assistant tokens for typed chat or clicked suggestions
```

Key files:

- `src/hooks/useAudioRecorder.ts`: MediaRecorder lifecycle, 30-second stop/restart chunking, final partial chunk handling, stream cleanup.
- `src/hooks/useSessionCycle.ts`: serializes the live pipeline so audio chunks process as `audio -> transcribe -> append transcript -> generate suggestions`.
- `src/hooks/useTranscription.ts`: client-side transcription request state and transcript storage.
- `src/hooks/useSuggestions.ts`: manual and automatic suggestion generation state.
- `src/hooks/useChat.ts`: streamed chat requests and incremental assistant message updates.
- `src/store/useSessionStore.ts`: single session store for settings, transcript, suggestions, chat, UI flags, and notifications.
- `src/app/api/transcribe/route.ts`: thin Groq Whisper proxy.
- `src/app/api/suggestions/route.ts`: thin structured JSON suggestions proxy with validation and retry.
- `src/app/api/chat/route.ts`: thin streaming chat proxy.

## 6. Prompt engineering strategy

Default prompts live in `src/lib/prompts.ts` and are editable in Settings.

The live suggestions prompt is tuned for four evaluation scenarios:

- Interview-style conversations
- Technical and system design discussions
- Casual conversations
- Q&A-style discussions

The prompt emphasizes:

- Exactly three suggestions per successful batch.
- Context-sensitive suggestion types: `ANSWER`, `QUESTION`, `TALKING_POINT`, `FACT_CHECK`, and `INSIGHT`.
- Useful previews that stand on their own before clicking.
- Reduced repetition across batches.
- Safe grounding in the recent transcript instead of invented facts.

The detailed answer prompt is separate from direct chat. Clicked suggestions are expected to expand beyond the preview with a stronger answer, rationale, caveat, or talk track.

The direct chat prompt tells the assistant to distinguish transcript-grounded answers from general knowledge. If the transcript does not contain enough information, the assistant should say so briefly before giving a general framework when helpful.

## 7. Suggestions strategy and anti-repetition approach

Suggestions use structured JSON output from Groq chat completions. The server route requests this shape:

```json
{
  "suggestions": [
    {
      "type": "ANSWER",
      "title": "Short title",
      "preview": "Standalone useful preview"
    }
  ]
}
```

Server-side validation enforces:

- The response contains a `suggestions` array.
- The array length is exactly 3.
- Each suggestion has a valid type, non-empty title, and non-empty preview.
- Titles are distinct within the batch.
- Titles do not repeat titles from the last two suggestion batches.

If the first model response is malformed or invalid, the suggestions route retries once with the validation reason. Failed generations do not wipe old suggestion batches.

## 8. Context-window decisions

The app uses character-based recent context windows to keep requests fast and focused:

- Suggestions: `5,500` characters
- Clicked suggestion detail answers: `8,000` characters
- Direct chat: `10,000` characters

These defaults are intentionally recent-context biased. Live suggestions should react to what just happened, not the entire meeting history. Chat gets a slightly larger window because users may ask broader follow-up questions.

The export includes full session data, so short model context windows do not mean session data is lost.

## 9. Orchestration and latency decisions

Audio capture uses stop-and-restart chunking instead of `MediaRecorder.start(timeslice)`. This makes each emitted blob complete and more likely to be transcribable by Whisper.

The live pipeline is serialized:

```text
audio chunk -> transcribe -> append transcript -> generate suggestions
```

Important latency choices:

- A single MediaStream is reused while recording.
- Every 30 seconds, the recorder stops, emits a complete blob, and restarts using the same stream.
- Stopping recording mid-cycle still processes the final partial chunk.
- If a new audio chunk arrives while transcription is running, it waits in the pipeline queue.
- Suggestion generation is guarded so overlapping requests do not create duplicate batches.
- Chat remains usable during recording and suggestion generation.

## 10. Error-handling strategy

The app handles expected failures without crashing:

- Missing or invalid API key: controls are gated and the user is directed to Settings.
- Groq rate limit: a retry-oriented toast appears.
- Offline browser state: actions are blocked safely with a visible status banner.
- Microphone permission denied: the message explains how to recover.
- Empty or silent audio: no junk transcript chunk is stored.
- Transcription failure: loading state resets and existing transcript remains intact.
- Malformed suggestions JSON: the server retries once, then keeps old batches if generation fails.
- Chat stream failure: streaming state resets and chat history is preserved as safely as possible.

Toast notifications and status banners are lightweight and implemented locally without extra libraries.

## 11. Tradeoffs and known limitations

- API keys are stored in browser `localStorage` for assignment simplicity. A production multi-user app would likely use a server-side secret, user auth, or short-lived encrypted credentials.
- MediaRecorder support varies by browser. Chrome and Edge are the safest targets. Safari support depends on available MIME types and browser version.
- Whisper transcription quality depends on microphone quality, background noise, and supported audio container output.
- Suggestions use title-based anti-repetition, which is simple and fast but not semantic deduplication.
- Context windows are character-based, not token-count based.
- There is no persistent backend database; refreshing the browser preserves settings only, not the live session transcript/suggestions/chat.
- There is no automated test suite in this prototype.
- The app does not implement speaker diarization.

## 12. What I would improve with more time

- Add automated unit and integration tests for route validation, stream parsing, and store behavior.
- Add semantic anti-repetition using embeddings or model-side comparison against compressed suggestion history.
- Add speaker labels and optional diarization.
- Add secure account-based API key handling for production use.
- Add transcript editing or correction before suggestion generation.
- Add configurable transcription language and model selection.
- Add observability for latency by pipeline stage.
- Add an evaluation harness with canned transcripts for prompt regression testing.

## Deployment notes

This app is ready for Vercel deployment with the standard Next.js preset.

Recommended Vercel settings:

- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: leave default
- Node version: 20 or newer
- Environment variables: none required for Groq by default

Important deployment notes:

- Microphone access requires HTTPS in production, which Vercel provides.
- The deployed app works with a user-pasted Groq API key from Settings.
- The API routes are same-origin proxies, so browser CORS issues with Groq are avoided.
- `/api/transcribe` explicitly uses the Node.js runtime for file upload compatibility.

## How to use the app during evaluation

1. Open the deployed or local app.
2. Click Settings and paste a Groq API key.
3. Optionally review or adjust the prompts and context windows.
4. Click the mic button at the top of the Transcript panel.
5. Speak for at least one chunk cycle, or stop early to process a partial chunk.
6. Watch transcript chunks appear, then review the newest suggestion batch.
7. Click a suggestion to stream a detailed answer into chat.
8. Ask a typed chat question to compare direct chat behavior.
9. Use Export to download the full transcript, suggestions, chat history, settings, and session metadata.
