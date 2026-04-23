---
name: TwinMind Live Suggestions
overview: Build a three-column web app (Transcript | Suggestions | Chat) that captures live mic audio, transcribes it in 30-second chunks via Groq Whisper, generates 3 context-aware suggestions via GPT-OSS-120B, and supports a chat panel for detailed answers -- all deployed to Vercel with sub-second perceived latency.
todos:
  - id: phase-01-scaffold
    content: "Phase 1: Scaffold Next.js 15 + TypeScript + Tailwind + Zustand + groq-sdk. Types, constants, prompts, store, 3-column layout shell."
    status: pending
  - id: phase-02-settings
    content: "Phase 2: SettingsModal with API key, prompt textareas, context window inputs. localStorage persistence. API key gate banner."
    status: pending
  - id: phase-03-audio
    content: "Phase 3: useAudioRecorder hook with 30s stop-restart cycle. MicButton component. Browser compatibility. Console-log blob sizes."
    status: pending
  - id: phase-04-transcribe
    content: "Phase 4: /api/transcribe route + useTranscription hook. TranscriptPanel with timestamped chunks and auto-scroll."
    status: pending
  - id: phase-05-suggestions
    content: "Phase 5: /api/suggestions route + useSuggestions hook. SuggestionCard, SuggestionBatch, SuggestionsPanel. JSON mode, type taxonomy, anti-repetition."
    status: pending
  - id: phase-06-chat
    content: "Phase 6: /api/chat route (SSE streaming) + useChat hook. ChatPanel with streaming messages. Wire suggestion clicks to chat."
    status: pending
  - id: phase-07-orchestration
    content: "Phase 7: Wire full auto-cycle (audio -> transcribe -> suggestions). Manual refresh button. Handle race conditions and queuing."
    status: pending
  - id: phase-08-export
    content: "Phase 8: Export button. Build JSON with transcript + suggestion batches + chat + timestamps. File download."
    status: pending
  - id: phase-09-errors
    content: "Phase 9: Toast system. Handle 401, 429, offline, mic denied, empty transcript, JSON parse errors. visibilitychange."
    status: pending
  - id: phase-10-polish
    content: "Phase 10: Loading skeletons, typing indicator, animations, keyboard shortcuts, empty states, responsive layout."
    status: pending
  - id: phase-11-prompts
    content: "Phase 11: Real-world testing across 4 conversation types. Tune prompts, context windows, temperature. Document iterations."
    status: pending
  - id: phase-12-deploy
    content: "Phase 12: Deploy to Vercel. End-to-end test with fresh key. Write thorough README. Clean up dead code."
    status: pending
isProject: false
---

# TwinMind Live Suggestions -- Full Implementation Plan

---

## 1. Product Requirements Summary

A single-page web app with three columns:

- **Left -- Transcript**: Start/stop mic, auto-scrolling transcript that appends every ~30s
- **Middle -- Suggestions**: 3 fresh suggestion cards per cycle (newest on top, older batches below), each tappable for detail; a manual refresh button
- **Right -- Chat**: Clicking a suggestion opens a detailed answer here; users can also type free-form questions; one continuous session, no persistence
- **Settings**: Groq API key input, editable prompts, context window sizes
- **Export**: One button dumps transcript + all suggestion batches + full chat with timestamps (JSON)

No login, no database, no persistence across reloads.

---

## 2. Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js 15 (App Router)** | API routes as thin proxy, SSR-ready, trivial Vercel deploy |
| Language | **TypeScript** | Type safety across API boundaries, assignment expects clean code |
| Styling | **Tailwind CSS** | Rapid prototyping, zero CSS files, responsive 3-column grid |
| State | **Zustand** | Minimal boilerplate, one store for the whole session |
| Audio | **Web Audio API + MediaRecorder** | Browser-native, no dependencies |
| AI | **Groq SDK (`groq-sdk`)** | Official TypeScript SDK, streaming support, OpenAI-compatible |
| Deployment | **Vercel** | Zero-config for Next.js, free tier, instant deploys |

No additional UI library. Tailwind + hand-crafted components keeps the bundle small and avoids framework lock-in.

---

## 3. App Architecture

```mermaid
graph TB
  subgraph browser [Browser]
    Mic[Microphone] -->|"Web Audio API"| Recorder[MediaRecorder]
    Recorder -->|"30s audio blob"| FE[React Frontend]
    FE -->|"POST /api/transcribe"| API1[API Route: Transcribe]
    FE -->|"POST /api/suggestions"| API2[API Route: Suggestions]
    FE -->|"POST /api/chat"| API3["API Route: Chat (SSE)"]
  end

  subgraph server [Next.js API Routes]
    API1 -->|"audio/webm"| Whisper["Groq Whisper Large V3"]
    API2 -->|"transcript context"| GPT["Groq GPT-OSS-120B"]
    API3 -->|"transcript + history"| GPT
  end

  Whisper -->|"text"| API1
  GPT -->|"3 suggestions JSON"| API2
  GPT -->|"streamed answer"| API3

  API1 -->|"transcript chunk"| FE
  API2 -->|"suggestion batch"| FE
  API3 -->|"SSE tokens"| FE
```

Key design decision: **API routes act as a thin proxy**. The user's Groq API key is sent in the request header from the browser, forwarded to Groq by the server. This avoids CORS issues (browsers cannot call Groq directly) while keeping the server stateless.

---

## 4. Folder Structure

```
src/
  app/
    layout.tsx              -- Root layout, font, metadata
    page.tsx                -- Main 3-column layout shell
    globals.css             -- Tailwind base + minimal custom styles
    api/
      transcribe/route.ts   -- POST: audio blob -> Whisper -> text
      suggestions/route.ts  -- POST: transcript -> GPT-OSS -> 3 suggestions JSON
      chat/route.ts         -- POST: message + context -> GPT-OSS -> SSE stream
  components/
    Header.tsx              -- Logo, settings gear, export button
    TranscriptPanel.tsx     -- Left column: mic button + scrolling transcript
    SuggestionsPanel.tsx    -- Middle column: refresh button + stacked batches
    ChatPanel.tsx           -- Right column: messages + input
    MicButton.tsx           -- Start/stop toggle with recording indicator
    SuggestionCard.tsx      -- Single tappable suggestion card
    SuggestionBatch.tsx     -- Group of 3 cards with timestamp
    ChatMessage.tsx         -- Single chat bubble (user or assistant)
    SettingsModal.tsx       -- API key + prompt + context window fields
    ExportButton.tsx        -- Triggers JSON download
  hooks/
    useAudioRecorder.ts     -- MediaRecorder lifecycle, 30s chunking
    useTranscription.ts     -- Sends audio, updates transcript store
    useSuggestions.ts       -- Requests suggestions after new transcript
    useChat.ts              -- Sends chat messages, handles SSE stream
    useAutoScroll.ts        -- Auto-scroll to bottom of a container
  lib/
    prompts.ts              -- All default prompts (suggestions, detail, chat)
    audio.ts                -- Audio blob helpers (combine chunks, mime type detection)
    export.ts               -- Build and download export JSON
    groq.ts                 -- Groq SDK factory (instantiate with user's key)
    constants.ts            -- Default context window sizes, timing constants
  store/
    useSessionStore.ts      -- Zustand store: transcript, suggestions, chat, settings
  types/
    index.ts                -- Shared types: Suggestion, ChatMessage, TranscriptChunk, etc.
```

---

## 5. End-to-End Data Flow

### Recording Cycle (every 30 seconds)

```mermaid
sequenceDiagram
  participant User
  participant Mic as MediaRecorder
  participant FE as React State
  participant T as /api/transcribe
  participant S as /api/suggestions
  participant Groq

  User->>Mic: Click Start
  loop Every 30 seconds
    Mic->>FE: audio blob (webm/opus)
    FE->>T: POST audio + API key
    T->>Groq: Whisper Large V3
    Groq-->>T: transcript text
    T-->>FE: { text, timestamp }
    FE->>FE: Append to transcript store
    FE->>S: POST recent transcript + prev suggestions + API key
    S->>Groq: GPT-OSS-120B (JSON mode)
    Groq-->>S: 3 suggestions JSON
    S-->>FE: suggestion batch
    FE->>FE: Prepend batch to suggestions list
  end
```

### Chat Flow (on click or type)

```mermaid
sequenceDiagram
  participant User
  participant FE as React State
  participant C as /api/chat
  participant Groq

  User->>FE: Click suggestion OR type question
  FE->>FE: Add user message to chat
  FE->>C: POST message + full transcript + chat history + API key
  C->>Groq: GPT-OSS-120B (streaming)
  loop Token stream
    Groq-->>C: token
    C-->>FE: SSE event
    FE->>FE: Append token to assistant message
  end
```

---

## 6. Exact Modules and Components

### API Routes

- **`/api/transcribe`** -- Accepts `FormData` with audio file + API key header. Calls `groq.audio.transcriptions.create()` with model `whisper-large-v3`. Returns `{ text: string, timestamp: number }`.
- **`/api/suggestions`** -- Accepts JSON body: `{ transcript, previousSuggestions, systemPrompt, contextWindow }` + API key header. Calls `groq.chat.completions.create()` with model `openai/gpt-oss-120b`, `response_format: { type: "json_object" }`. Returns 3 suggestions.
- **`/api/chat`** -- Accepts JSON body: `{ messages, transcript, systemPrompt, contextWindow }` + API key header. Calls `groq.chat.completions.create()` with `stream: true`. Returns SSE stream.

### React Components

- **`TranscriptPanel`** -- Renders list of `TranscriptChunk` objects with timestamps. Contains `MicButton`. Uses `useAutoScroll`.
- **`SuggestionsPanel`** -- Renders list of `SuggestionBatch` groups (newest first). Contains refresh button. Shows loading skeleton while fetching.
- **`ChatPanel`** -- Renders chat messages. Contains text input with send button. Shows streaming indicator. Uses `useAutoScroll`.
- **`SuggestionCard`** -- Displays suggestion type badge, title, and preview text. On click, dispatches to chat.
- **`SettingsModal`** -- Form with: API key input, textarea for each prompt (suggestions, detail, chat), number inputs for context windows, save to Zustand store (persisted to localStorage).

### Custom Hooks

- **`useAudioRecorder`** -- Manages `MediaRecorder` lifecycle. Every 30 seconds: stops recorder, emits the audio blob, starts a new recorder. Handles browser compatibility (webm vs mp4 fallback for Safari).
- **`useTranscription`** -- Takes audio blob, sends to `/api/transcribe`, updates store.
- **`useSuggestions`** -- Triggered after transcription completes. Sends transcript context to `/api/suggestions`, updates store.
- **`useChat`** -- Sends message to `/api/chat`, reads SSE stream, updates store token-by-token.

### Store (Zustand)

Single store with slices:

```typescript
interface SessionState {
  // Settings
  apiKey: string;
  suggestionsPrompt: string;
  detailPrompt: string;
  chatPrompt: string;
  suggestionsContextWindow: number;  // in characters
  chatContextWindow: number;

  // Session data
  transcriptChunks: TranscriptChunk[];
  suggestionBatches: SuggestionBatch[];
  chatMessages: ChatMessage[];
  
  // UI state
  isRecording: boolean;
  isTranscribing: boolean;
  isGeneratingSuggestions: boolean;
}
```

---

## 7. Prompt Engineering Strategy

### A. Live Suggestions Prompt

**Goal**: Produce 3 varied, useful, context-specific suggestions every 30 seconds.

**Default system prompt**:

```
You are a real-time meeting copilot analyzing a live conversation transcript.
Generate exactly 3 suggestions that would be immediately useful to the
participant right now.

SUGGESTION TYPES -- pick the best mix based on what just happened:
- ANSWER: Someone asked a question -- provide the answer directly.
- QUESTION: A smart follow-up question to deepen or redirect discussion.
- TALKING_POINT: A relevant point, statistic, or angle to bring up next.
- FACT_CHECK: A claim was made -- verify, correct, or add nuance.
- INSIGHT: A non-obvious connection, implication, or takeaway from what was said.

RULES:
1. The "preview" field alone must deliver standalone value -- treat it as a
   micro-answer the user can glance at without clicking.
2. Pick types that match context. If a question was just asked, lead with
   ANSWER. If discussion is meandering, suggest a QUESTION to refocus.
3. Be specific. Reference actual names, topics, and numbers from the
   transcript. Never be generic.
4. Do NOT repeat any suggestion from PREVIOUS SUGGESTIONS below.
5. Output valid JSON: { "suggestions": [ { "type", "title", "preview" } ] }
```

**User message template**:

```
PREVIOUS SUGGESTIONS (do not repeat):
{last 2 batches, titles only}

TRANSCRIPT (most recent conversation):
{last N characters of transcript, configurable, default 3000 chars}
```

**Why this works**:
- Explicit type taxonomy forces variety
- "Match context" rule makes the model reason about what just happened
- Previous suggestions list prevents staleness
- Short preview-as-value means even unclicked cards are useful
- JSON mode ensures parseable output

### B. Detailed Answer on Click

**Goal**: When a suggestion is clicked, provide a comprehensive, well-structured answer using broader transcript context.

**Default system prompt**:

```
You are a meeting assistant. The user clicked on a suggestion during a live
conversation and wants a detailed answer.

Provide a thorough, well-structured response about the topic below. Use the
transcript context to make your answer directly relevant to the ongoing
discussion. Format with clear paragraphs and bullet points where helpful.
Be actionable and specific.
```

**User message template**:

```
SUGGESTION CLICKED:
Type: {type}
Title: {title}
Preview: {preview}

MEETING TRANSCRIPT:
{last M characters, configurable, default 8000 chars}

Provide a detailed answer about: "{title}"
```

### C. Direct User Chat

**Default system prompt**:

```
You are a helpful meeting assistant with access to the live transcript of an
ongoing conversation. Answer the user's question concisely and specifically,
drawing from the transcript when relevant. If the transcript doesn't contain
enough information, use your general knowledge but note what came from the
meeting vs. general knowledge.
```

**User message**: Standard chat with transcript prepended as context and full chat history as prior messages.

### Prompt Engineering Principles Applied

1. **Role anchoring** -- Each prompt starts with a specific role
2. **Structured output** -- Suggestions use JSON mode, not free text
3. **Anti-repetition** -- Previous suggestions passed explicitly
4. **Context-aware typing** -- Type taxonomy + "match context" instruction
5. **Value density** -- "Preview must deliver standalone value" forces useful previews

---

## 8. Transcript Chunking Strategy (30-Second Cycles)

### Audio Capture

1. On "Start": request `navigator.mediaDevices.getUserMedia({ audio: true })`
2. Create `MediaRecorder` with `mimeType: 'audio/webm;codecs=opus'` (fallback to `audio/mp4` for Safari)
3. Call `recorder.start()` -- collect all `dataavailable` chunks into a buffer array
4. Every 30 seconds (via `setInterval`):
   - Call `recorder.stop()` -- this triggers a final `dataavailable` + `onstop`
   - On `onstop`: combine buffered chunks into one `Blob`, dispatch to transcription pipeline
   - Immediately create and start a **new** `MediaRecorder` on the same stream
5. On "Stop": clear interval, stop recorder, send final partial chunk if non-empty

### Why stop-and-restart (not `timeslice`)

- `timeslice` produces fragments that may lack the WebM header, making individual chunks unplayable/untranscribable
- Stop-and-restart produces complete, self-contained audio files every 30 seconds
- Whisper is optimized for 30-second segments (per Groq docs)
- The gap between stop and restart is <5ms -- imperceptible

### Transcript Accumulation

- Each chunk returns `{ text, timestamp }` from Whisper
- Append to the store's `transcriptChunks` array
- Full transcript = `chunks.map(c => c.text).join(' ')`
- Display with timestamps in the UI

---

## 9. Context Window Strategy

### Default values (configurable in settings):

- **Suggestions context**: **3,000 characters** (~750 tokens, ~3 minutes of speech)
  - Rationale: Suggestions must reflect what is happening *right now*. Too much old context dilutes relevance and wastes tokens.
- **Detailed answer context**: **10,000 characters** (~2,500 tokens, ~10 minutes)
  - Rationale: Detailed answers may reference earlier discussion points. Broader context enables richer answers.
- **Chat context**: **16,000 characters** (~4,000 tokens, ~15 minutes)
  - Rationale: Free-form questions may reference anything in the meeting. Use as much as practical.

### Truncation Strategy

- Always truncate from the **beginning** (keep the most recent text)
- Add a preamble: `"[...earlier conversation omitted...]\n\n"` when truncated, so the model knows context was cut
- For very long sessions, consider including first 500 chars + last N chars to preserve meeting topic/intro

### Token Budget Estimation

Per 30-second suggestion cycle:
- Input: ~100 tokens (system prompt) + ~750 tokens (transcript context) + ~100 tokens (previous suggestions) = ~950 tokens
- Output: ~200 tokens (3 suggestions JSON)
- **Total: ~1,150 tokens per cycle, or ~2,300 tokens/minute**

This leaves headroom for chat requests within Groq's rate limits.

---

## 10. Latency Optimization

1. **Parallel pipeline**: Send audio to Whisper; as soon as transcript returns, immediately fire the suggestions request. Do not wait for UI rendering between steps.
2. **Streaming for chat**: Use SSE (`ReadableStream`) for all chat/detail responses. First token appears in <500ms on Groq.
3. **JSON mode for suggestions**: Use `response_format: { type: "json_object" }` -- avoids the model generating explanatory preamble, reducing output tokens and time.
4. **Minimal audio payload**: Browser-native webm/opus is already compressed. 30 seconds of speech is ~50-100KB. No additional compression needed.
5. **Optimistic UI**: Show a loading skeleton in the suggestions panel immediately when a new cycle starts. Show a typing indicator in chat immediately on send.
6. **No unnecessary re-renders**: Zustand with selectors prevents cascade re-renders.
7. **Edge runtime** (optional): Deploy API routes as Edge Functions on Vercel for lower cold-start latency.

---

## 11. Error Handling and Edge Cases

| Scenario | Handling |
|----------|----------|
| No API key set | Disable mic button, show banner: "Paste your Groq API key in Settings" |
| Invalid API key | Catch 401, show toast: "Invalid API key. Check Settings." |
| Rate limit hit (429) | Catch, show toast with retry-after time. Auto-retry after delay. |
| Mic permission denied | Catch `NotAllowedError`, show clear instructions |
| Silent audio chunk (no speech) | Whisper returns empty string -- skip suggestions for this cycle, don't add empty chunk |
| Whisper returns garbled text | Nothing to do -- the model handles noisy input; suggestions will adapt |
| Suggestions JSON parse failure | Wrap in try/catch, retry once; if still fails, show "Suggestions unavailable" for this cycle |
| Network disconnection | Detect with `navigator.onLine`, pause recording, show reconnection banner |
| Very long session (1hr+) | Transcript grows large -- only send the configurable window to the API, but keep full transcript in store for export |
| Browser tab backgrounded | Some browsers throttle timers -- use `visibilitychange` event to catch up on return |
| Safari/Firefox compatibility | Feature-detect `MediaRecorder` mime types, fall back gracefully |

---

## 12. Export Format

Single JSON file downloaded as `twinmind-session-{ISO-timestamp}.json`:

```json
{
  "exportedAt": "2026-04-22T15:30:00Z",
  "sessionDuration": "00:45:12",
  "transcript": [
    {
      "timestamp": "2026-04-22T15:00:00Z",
      "chunkIndex": 0,
      "text": "So let's talk about the Q2 roadmap..."
    }
  ],
  "suggestionBatches": [
    {
      "timestamp": "2026-04-22T15:00:30Z",
      "batchIndex": 0,
      "suggestions": [
        {
          "type": "TALKING_POINT",
          "title": "Q2 roadmap priorities",
          "preview": "Consider leading with the 3 highest-impact items..."
        }
      ]
    }
  ],
  "chat": [
    {
      "timestamp": "2026-04-22T15:01:05Z",
      "role": "user",
      "content": "What are the Q2 roadmap priorities?",
      "source": "suggestion_click"
    },
    {
      "timestamp": "2026-04-22T15:01:07Z",
      "role": "assistant",
      "content": "Based on the discussion, the key priorities..."
    }
  ]
}
```

Also provide a "Copy as text" option that formats the same data as readable plain text for quick pasting.

---

## 13. Implementation Phases (Detailed)

### Phase 1 -- Project Scaffold and Types

**Goal**: A running Next.js app with the 3-column layout skeleton, all shared types defined, Zustand store initialized, and default prompts/constants centralized. Nothing functional yet -- just the shell.

**Files to create**:
- `package.json` (via `npx create-next-app`)
- `src/types/index.ts` -- `TranscriptChunk`, `Suggestion`, `SuggestionBatch`, `ChatMessage`, `SessionSettings`
- `src/lib/constants.ts` -- `CHUNK_INTERVAL_MS = 30000`, default context window sizes, model names
- `src/lib/prompts.ts` -- default system prompts for suggestions, detail answers, and chat (hardcoded strings)
- `src/store/useSessionStore.ts` -- Zustand store with all state slices + actions (add chunk, add batch, add message, update settings)
- `src/app/layout.tsx` -- root layout with Inter font, metadata
- `src/app/page.tsx` -- 3-column grid shell with placeholder text in each column
- `src/app/globals.css` -- Tailwind directives
- `src/components/Header.tsx` -- top bar with app title, placeholder settings/export buttons

**Logic to implement**:
- Zustand store shape with typed actions: `addTranscriptChunk()`, `addSuggestionBatch()`, `addChatMessage()`, `updateSettings()`
- localStorage hydration for `apiKey` and settings only (use Zustand `persist` middleware scoped to settings slice)
- Tailwind 3-column responsive grid: `grid grid-cols-1 md:grid-cols-3` with proper gap/padding
- All type definitions with JSDoc comments

**What should be working after this phase**:
- `npm run dev` shows a 3-column layout with placeholder panels
- Zustand store can be inspected in React DevTools
- Types are importable from `@/types`
- Prompts are importable from `@/lib/prompts`

**Common mistakes to avoid**:
- Forgetting `"use client"` on components that use Zustand -- the store and any component reading from it must be client components
- Making the store too granular (multiple stores) or too flat (no actions) -- one store with clear action methods is right
- Not setting up path aliases (`@/`) in `tsconfig.json` -- `create-next-app` does this by default, but verify
- Skipping types early and using `any` -- this will snowball into bugs later; define types now

---

### Phase 2 -- Settings Modal

**Goal**: A working settings dialog where the user pastes their Groq API key and edits prompts/context windows. All features gated behind "API key is set."

**Files to create**:
- `src/components/SettingsModal.tsx` -- modal overlay with form fields
- `src/lib/groq.ts` -- factory function: `createGroqClient(apiKey: string)` that returns a `Groq` instance

**Logic to implement**:
- Modal triggered by gear icon in Header
- Fields: API key (password input with show/hide toggle), suggestion prompt (textarea), detail prompt (textarea), chat prompt (textarea), suggestions context window (number, in chars), chat context window (number, in chars)
- "Save" writes to Zustand store, which auto-persists to localStorage via middleware
- "Reset to defaults" button that restores values from `prompts.ts` and `constants.ts`
- On `page.tsx`: if `apiKey` is empty, show a prominent banner: "Paste your Groq API key in Settings to get started"
- `groq.ts`: thin wrapper that instantiates `new Groq({ apiKey, dangerouslyAllowBrowser: false })` -- this will be used server-side in API routes

**What should be working after this phase**:
- Open settings, paste an API key, close modal -- key persists across page reloads
- Edit a prompt, reload -- prompt persists
- API key empty -> banner visible, mic button disabled
- API key set -> banner hidden

**Common mistakes to avoid**:
- Storing the API key in a cookie or sending it as a query parameter -- always send as a request header (`x-api-key`)
- Forgetting to handle the case where localStorage is unavailable (private browsing in some browsers) -- wrap in try/catch
- Making the modal unclose-able if there's a validation error -- always allow closing
- Not providing sensible defaults -- every field should have a pre-filled default value from `prompts.ts`/`constants.ts`

---

### Phase 3 -- Audio Capture and Chunking

**Goal**: Press a mic button, see a recording indicator, and every 30 seconds get a valid audio blob logged to the console. No transcription yet -- just prove audio capture works.

**Files to create**:
- `src/hooks/useAudioRecorder.ts` -- the core audio hook
- `src/lib/audio.ts` -- helper: `getSupportedMimeType()` that returns `audio/webm;codecs=opus` or fallback
- `src/components/MicButton.tsx` -- toggle button with recording state visual
- `src/components/TranscriptPanel.tsx` -- left column shell, contains MicButton, will hold transcript later

**Logic to implement**:
- `useAudioRecorder` hook:
  - `startRecording()`: call `getUserMedia({ audio: true })`, create `MediaRecorder` with best supported mime type, call `recorder.start()`, start 30s interval timer
  - On each `dataavailable`: push chunk to a `chunksRef` buffer array
  - On interval tick: call `recorder.stop()` (triggers final `dataavailable` + `onstop`), then create new `MediaRecorder` on same stream and start it, clear chunksRef
  - On `onstop`: combine `chunksRef` into single `Blob`, call `onChunkReady(blob)` callback
  - `stopRecording()`: clear interval, stop recorder, release stream tracks, emit final partial blob if non-empty
  - Return: `{ isRecording, startRecording, stopRecording }`
- MicButton: large circular button, red/pulsing when recording, grey when stopped
- `getSupportedMimeType()`: check `MediaRecorder.isTypeSupported()` for webm, then mp4, then default

**What should be working after this phase**:
- Click mic -> browser asks for permission -> recording indicator appears
- Every 30 seconds a `console.log` fires with the blob size (should be ~50-150KB)
- Click stop -> recording stops, final blob emitted
- Works in Chrome. Safari fallback mime type selected correctly (testable in DevTools)

**Common mistakes to avoid**:
- Using `timeslice` in `recorder.start(30000)` instead of stop-restart -- timeslice chunks lack container headers and won't transcribe independently
- Not cleaning up the `MediaStream` tracks on stop -- this leaves the browser mic indicator on
- Creating a new `getUserMedia` stream each cycle instead of reusing the original stream -- causes mic permission re-prompts and audible clicks
- Forgetting to handle the edge case where the user stops recording mid-chunk -- the partial blob must still be emitted
- Not wrapping `getUserMedia` in try/catch -- `NotAllowedError` and `NotFoundError` must show user-friendly messages

---

### Phase 4 -- Transcription Pipeline

**Goal**: Audio blobs are sent to Groq Whisper and transcript text appears in the left panel. This is the first real API integration.

**Files to create**:
- `src/app/api/transcribe/route.ts` -- POST handler
- `src/hooks/useTranscription.ts` -- sends blob, updates store
- `src/hooks/useAutoScroll.ts` -- generic hook that scrolls a ref to bottom on content change

**Logic to implement**:
- **API route** (`/api/transcribe`):
  - Read API key from `x-api-key` request header
  - Read audio file from `FormData`
  - Instantiate `Groq` client with the key
  - Call `groq.audio.transcriptions.create({ file, model: 'whisper-large-v3', response_format: 'json' })`
  - Return `{ text: transcription.text }`
  - Error handling: catch 401 (bad key), 429 (rate limit), 413 (file too large), return appropriate status codes and messages
- **useTranscription hook**:
  - Accepts the audio blob from `useAudioRecorder`'s callback
  - Creates `FormData`, appends blob as `file` with filename `audio.webm`
  - POSTs to `/api/transcribe` with API key header
  - On success: calls `addTranscriptChunk({ text, timestamp: Date.now() })` on the store
  - Sets `isTranscribing` flag on store for loading UI
- **TranscriptPanel updates**:
  - Render `transcriptChunks` from store as a scrolling list
  - Each chunk shows a timestamp label (e.g., "0:30", "1:00") and the text
  - `useAutoScroll` keeps the panel scrolled to the bottom as new chunks arrive
- Wire it together in `page.tsx`: `useAudioRecorder` calls `useTranscription` in its `onChunkReady` callback

**What should be working after this phase**:
- Start recording, talk for 30 seconds -> transcript text appears in the left panel
- Timestamps show next to each chunk
- Panel auto-scrolls as new chunks arrive
- If API key is wrong, a toast/error appears (not a silent failure)
- Empty audio (silence) -> either empty text (skipped in UI) or very short text

**Common mistakes to avoid**:
- Sending the audio blob without setting the correct `Content-Type` in FormData -- `FormData` handles this automatically, do NOT set `Content-Type` header manually (the browser needs to set the multipart boundary)
- Not giving the file a proper filename with extension in FormData (`audio.webm`) -- Groq may reject files without recognized extensions
- Blocking the UI while waiting for transcription -- use loading states, don't disable the entire app
- Not handling empty transcription results (Whisper returns `""` for silence) -- skip adding empty chunks to the store

---

### Phase 5 -- Live Suggestions Engine

**Goal**: After each transcription chunk, 3 suggestion cards appear in the middle panel. This is the most important feature -- spend time on prompt quality here.

**Files to create**:
- `src/app/api/suggestions/route.ts` -- POST handler
- `src/hooks/useSuggestions.ts` -- requests suggestions after transcription
- `src/components/SuggestionsPanel.tsx` -- middle column with batches
- `src/components/SuggestionBatch.tsx` -- group of 3 cards with timestamp header
- `src/components/SuggestionCard.tsx` -- individual card with type badge, title, preview

**Logic to implement**:
- **API route** (`/api/suggestions`):
  - Read API key from header
  - Read JSON body: `{ transcript, previousSuggestions, systemPrompt }`
  - Build messages array: system prompt + user message (transcript context + previous suggestions)
  - Call `groq.chat.completions.create({ model: 'openai/gpt-oss-120b', messages, response_format: { type: 'json_object' }, temperature: 0.7 })`
  - Parse JSON from response content, validate it has 3 suggestions with required fields
  - Return the suggestions array
  - Error handling: JSON parse failures -> retry once with same request; API errors -> return status + message
- **useSuggestions hook**:
  - Called after `useTranscription` succeeds
  - Reads current transcript from store, slices to context window size
  - Reads last 2 suggestion batch titles for anti-repetition
  - POSTs to `/api/suggestions`
  - On success: calls `addSuggestionBatch({ timestamp, suggestions })` on store
  - Sets `isGeneratingSuggestions` flag for loading skeleton
- **SuggestionCard**:
  - Color-coded type badge (e.g., blue for QUESTION, green for ANSWER, orange for FACT_CHECK)
  - Bold title text
  - Preview text below
  - Subtle hover/click effect
  - `onClick` prop for Phase 6 (chat integration)
- **SuggestionsPanel**:
  - Refresh button at top (calls `useSuggestions.refresh()` manually)
  - Newest batch at top, older batches below with reduced opacity
  - Loading skeleton (3 placeholder cards with pulse animation) while generating

**What should be working after this phase**:
- Start recording -> talk for 30s -> transcript appears AND 3 suggestion cards appear
- Suggestions reference specific topics from what was said
- Suggestion types vary based on context
- New batches appear at the top every 30s cycle
- Older batches remain visible below
- Refresh button triggers a new batch immediately
- Loading skeleton shows while waiting for suggestions

**Common mistakes to avoid**:
- Not using `response_format: { type: "json_object" }` -- without it, the model may wrap JSON in markdown fences or add explanation text, causing parse failures
- Sending the entire transcript instead of the windowed context -- wastes tokens and dilutes recency
- Not passing previous suggestions for anti-repetition -- the model will repeat similar suggestions every cycle
- Making suggestion cards too small or text too truncated -- the preview must be readable at a glance
- Hardcoding a single suggestion type mix -- the whole point is that the model picks types dynamically

---

### Phase 6 -- Chat Panel with Streaming

**Goal**: Click a suggestion or type a question, and get a streamed detailed answer in the right panel.

**Files to create**:
- `src/app/api/chat/route.ts` -- POST handler with SSE streaming
- `src/hooks/useChat.ts` -- sends messages, reads SSE stream token by token
- `src/components/ChatPanel.tsx` -- right column with messages and input
- `src/components/ChatMessage.tsx` -- single message bubble

**Logic to implement**:
- **API route** (`/api/chat`):
  - Read API key, JSON body: `{ messages, transcript, systemPrompt }`
  - Build message array: system prompt (with transcript injected) + chat history messages
  - Call `groq.chat.completions.create({ model: 'openai/gpt-oss-120b', messages, stream: true })`
  - Return a `ReadableStream` that forwards each SSE chunk as `data: {token}\n\n`
  - Set response headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache`
- **useChat hook**:
  - `sendMessage(content, source)`:
    - Add user message to store (`addChatMessage({ role: 'user', content, source, timestamp })`)
    - Add placeholder assistant message to store (empty content, `isStreaming: true`)
    - Fetch `/api/chat` with full chat history + transcript context
    - Read response body as `ReadableStream` via `getReader()`
    - On each chunk: decode, parse SSE, append token to the assistant message in store
    - On stream end: set `isStreaming: false` on the message
  - Two entry points: suggestion click and manual text input
- **Suggestion click integration**:
  - `SuggestionCard.onClick` calls `sendMessage(suggestion.title + "\n" + suggestion.preview, 'suggestion_click')`
  - The detail prompt (not the chat prompt) is used as the system prompt for suggestion clicks
  - The chat prompt is used for free-form user questions
- **ChatPanel**:
  - Scrolling message list with auto-scroll
  - Each message: user messages right-aligned, assistant left-aligned
  - Streaming indicator (blinking cursor) while assistant is typing
  - Text input at bottom with send button (and Enter to send)
  - Disable input while a response is streaming

**What should be working after this phase**:
- Click a suggestion card -> it appears as a user message in chat -> assistant response streams in token by token
- Type a question -> same streaming behavior
- Full chat history maintained for the session
- Multiple back-and-forth messages work correctly
- Streaming feels fast (first token in <1s)

**Common mistakes to avoid**:
- Forgetting to set `Content-Type: text/event-stream` on the streaming response -- without it, the browser may buffer the entire response
- Reading the stream with `response.json()` instead of `response.body.getReader()` -- json() waits for the full response, defeating streaming
- Not handling the case where the user clicks a second suggestion while the first is still streaming -- either queue it or cancel the previous stream
- Sending the detail prompt for user-typed questions (should use the chat prompt) or vice versa
- Not including chat history in subsequent requests -- the model needs prior context for follow-ups

---

### Phase 7 -- Full Auto-Cycle Orchestration

**Goal**: The entire 30-second loop runs end-to-end automatically: audio capture -> transcription -> suggestions, with a manual refresh override.

**Files to create**:
- No new files. This phase wires existing hooks together in `page.tsx` (or a new orchestrator hook if needed: `src/hooks/useSessionCycle.ts`)

**Logic to implement**:
- Create `useSessionCycle` hook that composes: `useAudioRecorder` + `useTranscription` + `useSuggestions`
- Flow: `onChunkReady(blob)` -> `transcribe(blob)` -> on success -> `generateSuggestions()` -> done
- Manual refresh button: immediately calls `recorder.stop()` (emits current partial audio), which triggers the same pipeline
- Handle the overlap case: if transcription from cycle N is still in-flight when cycle N+1's blob arrives, queue it (don't fire two transcriptions in parallel)
- Add visual cycle indicator: a subtle progress bar or timer showing seconds until next refresh
- Edge case: if recording stops mid-cycle, the partial chunk still flows through the full pipeline

**What should be working after this phase**:
- Start recording -> every 30s the full pipeline runs automatically, hands-free
- Transcript grows, suggestions refresh, everything stays in sync
- Refresh button works at any point, interrupting the timer and restarting the 30s countdown
- No duplicate requests or race conditions
- The user can click suggestions / type in chat at any time without disrupting the cycle

**Common mistakes to avoid**:
- Firing suggestions before transcription completes -- suggestions need the latest transcript
- Not resetting the 30s timer when the manual refresh button is pressed -- this causes a double-fire shortly after manual refresh
- Allowing concurrent transcription requests -- Whisper calls should be serialized (one at a time) to avoid out-of-order transcript chunks
- Forgetting to handle the "stop recording" -> "partial blob" -> "pipeline runs" sequence -- the final chunk must still generate suggestions

---

### Phase 8 -- Export

**Goal**: One-click export of the entire session as a JSON file.

**Files to create**:
- `src/lib/export.ts` -- builds export object and triggers download
- `src/components/ExportButton.tsx` -- button in header

**Logic to implement**:
- `buildExportData()`: reads from Zustand store, constructs the JSON structure (transcript chunks, suggestion batches, chat messages, all with timestamps)
- `downloadExport()`: creates a `Blob` from JSON string, creates an object URL, triggers `<a>` click download
- Calculate `sessionDuration` from first transcript chunk timestamp to now
- Include the prompts and settings that were active during the session (so evaluators can see your configuration)
- ExportButton: simple button in Header, disabled if no session data exists

**What should be working after this phase**:
- Run a session, click export -> JSON file downloads
- File contains complete transcript, all suggestion batches, full chat history, timestamps on everything
- File is well-formatted (pretty-printed JSON with 2-space indent)

**Common mistakes to avoid**:
- Not including timestamps on every item -- the assignment says "with timestamps for each"
- Forgetting to include the suggestion batches (only exporting chat) -- the assignment specifically calls out "every suggestion batch"
- Making the filename generic (`export.json`) -- include a timestamp: `twinmind-session-2026-04-22T15-30-00.json`
- Not pretty-printing the JSON -- evaluators will read this file

---

### Phase 9 -- Error Handling and Edge Cases

**Goal**: The app handles every failure gracefully. Nothing crashes during a live demo.

**Files to create**:
- `src/components/Toast.tsx` -- lightweight toast notification system (or use a single simple component)

**Logic to implement**:
- Global error boundary wrapping the app (catches React render errors)
- Toast notification system for transient errors (API failures, rate limits)
- Specific error handlers:
  - 401 from any API route -> "Invalid API key" toast + open settings modal
  - 429 from any API route -> "Rate limited. Retrying in {n}s" toast + auto-retry with backoff
  - Network offline -> pause recording, show persistent banner, resume on reconnect
  - Mic permission denied -> clear message with browser-specific instructions
  - Empty transcript (silence) -> skip suggestions for this cycle silently
  - Suggestions JSON parse error -> retry once, then show "Couldn't generate suggestions" in that batch slot
- `visibilitychange` listener: when tab is re-focused after being backgrounded, check if timer drifted and force a cycle if needed
- Guard against calling APIs when apiKey is empty (don't even make the request)

**What should be working after this phase**:
- Paste a bad API key -> clear error message, not a crash
- Mute your mic and wait 30s -> no crash, suggestions batch is simply skipped
- Turn off wifi mid-session -> banner appears, recording pauses, resumes on reconnect
- Hit rate limits -> toast shows, retries automatically

**Common mistakes to avoid**:
- Catching errors silently (`catch {}`) -- always surface them to the user
- Showing raw API error messages to the user (e.g., Groq's error JSON) -- parse and show a human-friendly message
- Not testing the empty transcript case -- this will happen in the live interview if there's a pause in conversation
- Forgetting to reset loading states on error -- a stuck spinner is worse than an error message

---

### Phase 10 -- UI Polish and UX

**Goal**: The app looks professional, feels responsive, and handles real-world usage smoothly.

**Files to create**:
- No new files. Edits to existing components.

**Logic to implement**:
- Loading skeletons: pulse-animated placeholder cards in SuggestionsPanel while generating
- Typing indicator in ChatPanel (three bouncing dots) while streaming
- Smooth scroll behavior on TranscriptPanel and ChatPanel
- Timestamp formatting: relative times ("30s ago") for recent, absolute for older
- Cycle timer visualization: subtle countdown or progress indicator near the refresh button
- Keyboard shortcuts: global listeners for mic toggle, refresh, chat focus
- Responsive layout: on mobile, stack columns vertically or use tabs
- Color scheme: clean, professional, minimal -- match the TwinMind prototype aesthetic
- Micro-animations: cards fade in, batches slide down, messages appear with subtle transition
- Empty states: helpful text in each panel before session starts ("Click the mic to begin", "Suggestions will appear here", "Click a suggestion or ask a question")

**What should be working after this phase**:
- The app looks polished and professional
- No layout jank or content shifting during loading
- Works well on different screen sizes
- Feels smooth and responsive throughout a real conversation

**Common mistakes to avoid**:
- Over-animating -- subtle is better than flashy; don't add animations that delay information delivery
- Forgetting empty states -- a blank white panel on first load looks broken
- Not testing at realistic conversation lengths (10+ minutes) -- check that scroll performance stays smooth with many transcript chunks and suggestion batches
- Ignoring the prototype's layout -- the assignment says "build to this layout"

---

### Phase 11 -- Prompt Tuning and Real-World Testing

**Goal**: Test with real conversations and iterate on prompt quality until suggestions feel genuinely useful.

**Files to create**:
- No new files. Edits to `src/lib/prompts.ts` and possibly constants.

**Logic to implement**:
- Test scenario 1: **Job interview** -- talk about your background, answer common questions. Suggestions should surface smart follow-up talking points.
- Test scenario 2: **Technical discussion** -- discuss a system design topic. Suggestions should offer clarifications, fact-checks, and deeper questions.
- Test scenario 3: **Casual conversation** -- talk with someone about weekend plans. Suggestions should be lighter, more social.
- Test scenario 4: **Q&A session** -- ask and answer questions. ANSWER-type suggestions should dominate when questions are asked.
- For each scenario, evaluate: Are the 3 suggestions useful? Are types varied appropriately? Are previews valuable on their own? Is anything generic or repetitive?
- Tune: context window size (too small = no context, too large = diluted), temperature (too low = boring, too high = chaotic), prompt wording
- Document what you changed and why in comments in `prompts.ts`

**What should be working after this phase**:
- Suggestions feel qualitatively different across conversation types
- ANSWER type appears when someone asks a question
- FACT_CHECK appears when someone makes a verifiable claim
- QUESTION appears when discussion is meandering
- No two consecutive batches feel the same

**Common mistakes to avoid**:
- Only testing with one type of conversation -- the interview demo could be about anything
- Tuning prompts on short sessions and not testing on 15+ minute sessions -- context accumulation changes behavior
- Not documenting your tuning iterations -- interviewers will ask "what did you try?"
- Ignoring the detail answer quality -- suggestion clicks should produce notably better answers than the preview

---

### Phase 12 -- Deploy and README

**Goal**: Deployed, publicly accessible app with a thorough README.

**Files to create**:
- `README.md` -- setup, architecture, prompt strategy, tradeoffs
- `vercel.json` (if needed for configuration)

**Logic to implement**:
- Push to GitHub (public repo)
- Connect to Vercel, deploy
- Test end-to-end on the deployed URL with a fresh Groq API key
- README sections:
  - Quick start (clone, install, run)
  - Architecture overview (the 3-column layout, data flow)
  - Prompt engineering strategy (what context is passed, why, what types of suggestions, how anti-repetition works)
  - Tradeoffs made (why these context window sizes, why stop-restart for audio, why Zustand over Context)
  - Known limitations (rate limits on free tier, browser compatibility notes, no persistence)
  - What I would improve with more time

**What should be working after this phase**:
- Public URL works in any browser
- Paste a Groq API key -> full flow works
- README is readable and informative
- Code is clean, no dead code, no console.logs left in

**Common mistakes to avoid**:
- Forgetting to remove `console.log` debug statements
- Leaving the `.env` file in the repo or hardcoding an API key anywhere
- Not testing the deployed version (local works but deployed is broken due to env differences)
- Writing a one-paragraph README -- this is part of the evaluation; make it thorough
- Not testing with a completely fresh browser (no localStorage) -- simulate first-time user experience

---

## 14. What Interviewers Will Judge Most

1. **Suggestion quality above all else** -- Do the suggestions feel like a smart colleague is helping, or generic AI slop? This is the core product feature.
2. **Prompt engineering depth** -- Can you explain *why* you structured prompts the way you did? What context do you pass and why? What did you try and discard?
3. **Live demo resilience** -- During the interview, they will use it live. If it crashes, freezes, or shows garbage, that's a fail regardless of code quality.
4. **Context-aware variety** -- Do suggestions change character based on what's happening? (Question asked -> ANSWER type. Claim made -> FACT_CHECK. Lull -> QUESTION to re-engage.)
5. **Code readability** -- They said "code we'd want in our codebase." Clean abstractions, no dead code, sensible naming.
6. **Latency feel** -- How fast do suggestions appear after a cycle? How fast does the first chat token arrive?

---

## 15. What Would Make This Submission Stand Out

1. **Conversation phase detection** -- Detect whether the meeting is in intro, deep discussion, Q&A, or wrap-up, and tailor suggestion types accordingly. Add a single line to the prompt: "Current meeting phase appears to be: {phase}" using a lightweight heuristic (time elapsed + keyword detection).
2. **Suggestion "hit rate" tracking** -- Track which suggestions get clicked. Over the session, subtly bias toward types that the user engages with.
3. **Transcript enrichment** -- Show speaker diarization cues if Whisper provides them, or at minimum show clear timestamp markers for each 30s chunk.
4. **Graceful degradation** -- If rate-limited, show cached suggestions with a "rate limited, will retry" indicator instead of a blank panel.
5. **Thoughtful defaults + easy override** -- Ship with well-tuned default prompts, but let the evaluator tweak everything in settings. This shows confidence in your defaults AND engineering flexibility.
6. **README that reads like a design doc** -- Explain your prompt strategy, context window rationale, what you tried and discarded, and known limitations. Show you think like a product engineer, not just a coder.
7. **Keyboard shortcuts** -- `Space` to toggle mic, `R` to refresh suggestions, `Enter` to send chat -- small polish that signals attention to UX.
