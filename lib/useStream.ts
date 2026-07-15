"use client";
import { useRef, useState, useCallback } from "react";

export type StreamStatus = "idle" | "streaming" | "done" | "error" | "aborted";

export interface StreamMetrics {
  ttftMs: number | null;       // Time-to-first-token (null until measured)
  tokensPerSec: number;        // Running average over last 500ms window
  totalTokens: number;
  elapsedMs: number;
}

export interface ResolvedToolCall {
  tool: string;
  params: Record<string, unknown>;
}

export interface ProblemToggles {
  partialMarkdown: boolean;      // Use react-markdown (tolerant) vs naive dangerouslySetInnerHTML
  toolCallFragments: boolean;    // Accumulate fragments vs show raw
  structuredOutput: boolean;     // Live field detection vs raw parse-crash
  midStreamError: boolean;       // Show inline error vs silent swallow
  renderStorm: boolean;          // rAF batching vs setState per token
}

export interface UseStreamReturn {
  displayText: string;
  thinkingText: string;
  metrics: StreamMetrics;
  status: StreamStatus;
  toolCallResolved: ResolvedToolCall | null;
  toolCallRaw: string;           // Raw accumulated fragment string
  error: string | null;
  start: (stream: ReadableStream<Uint8Array>, toggles: ProblemToggles) => void;
  abort: () => void;
}

const INITIAL_METRICS: StreamMetrics = {
  ttftMs: null,
  tokensPerSec: 0,
  totalTokens: 0,
  elapsedMs: 0,
};

export function useStream(): UseStreamReturn {
  const [displayText, setDisplayText] = useState("");
  const [thinkingText, setThinkingText] = useState("");
  const [metrics, setMetrics] = useState<StreamMetrics>(INITIAL_METRICS);
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [toolCallResolved, setToolCallResolved] = useState<ResolvedToolCall | null>(null);
  const [toolCallRaw, setToolCallRaw] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Mutable refs so async loops see current values without stale closures
  const textBuf = useRef("");          // Accumulates text between rAF flushes
  const thinkingBuf = useRef("");
  const toolBuf = useRef("");
  const abortCtrlRef = useRef<AbortController | null>(null);
  const rafId = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const firstTokenTimeRef = useRef<number | null>(null);
  const tokenTimestamps = useRef<number[]>([]);  // Ring buffer for tokens/sec
  const totalTokensRef = useRef(0);
  const elapsedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const togglesRef = useRef<ProblemToggles | null>(null);

  const abort = useCallback(() => {
    abortCtrlRef.current?.abort();
  }, []);

  const start = useCallback((stream: ReadableStream<Uint8Array>, toggles: ProblemToggles) => {
    // Cancel any in-flight stream
    abortCtrlRef.current?.abort();
    if (rafId.current) cancelAnimationFrame(rafId.current);
    if (elapsedIntervalRef.current) clearInterval(elapsedIntervalRef.current);

    // Reset all state
    textBuf.current = "";
    thinkingBuf.current = "";
    toolBuf.current = "";
    totalTokensRef.current = 0;
    firstTokenTimeRef.current = null;
    tokenTimestamps.current = [];
    togglesRef.current = toggles;

    setDisplayText("");
    setThinkingText("");
    setToolCallResolved(null);
    setToolCallRaw("");
    setError(null);
    setMetrics(INITIAL_METRICS);
    setStatus("streaming");

    const ac = new AbortController();
    abortCtrlRef.current = ac;
    startTimeRef.current = performance.now();

    // Elapsed timer — updates every 100ms regardless of stream rate
    elapsedIntervalRef.current = setInterval(() => {
      setMetrics(m => ({ ...m, elapsedMs: performance.now() - startTimeRef.current }));
    }, 100);

    // ─── rAF flush loop ───────────────────────────────────────────────────────
    // When renderStorm toggle is OFF (the "good" path), we accumulate in refs
    // and flush to state here at ~60fps. This keeps React's reconciler from
    // being hammered with hundreds of setState calls per second.
    const scheduleFlush = () => {
      rafId.current = requestAnimationFrame(() => {
        if (textBuf.current !== "" || thinkingBuf.current !== "") {
          setDisplayText(textBuf.current);
          setThinkingText(thinkingBuf.current);
        }
        scheduleFlush();
      });
    };

    consumeStream(stream, ac, toggles, {
      onTextToken: (token: string) => {
        totalTokensRef.current++;
        const now = performance.now();

        // TTFT: time from stream start to first text_delta
        if (firstTokenTimeRef.current === null) {
          firstTokenTimeRef.current = now;
          const ttft = now - startTimeRef.current;
          setMetrics(m => ({ ...m, ttftMs: ttft }));
        }

        // Rolling tokens/sec over last 500ms
        tokenTimestamps.current.push(now);
        tokenTimestamps.current = tokenTimestamps.current.filter(t => now - t < 500);
        const tps = tokenTimestamps.current.length * 2; // tokens per 500ms * 2 = per sec

        textBuf.current += token;
        totalTokensRef.current;

        if (toggles.renderStorm) {
          // Render storm: setState on every single token — this IS the jank
          // Each call schedules a React re-render; at 30+ tok/sec this floods the scheduler
          setDisplayText(textBuf.current);
          setMetrics(m => ({
            ...m,
            totalTokens: totalTokensRef.current,
            tokensPerSec: tps,
          }));
        } else {
          // rAF path: only update metrics periodically
          setMetrics(m => ({
            ...m,
            totalTokens: totalTokensRef.current,
            tokensPerSec: tps,
          }));
        }
      },

      onThinkingToken: (token: string) => {
        thinkingBuf.current += token;
        if (toggles.renderStorm) {
          setThinkingText(thinkingBuf.current);
        }
      },

      onToolFragment: (fragment: string) => {
        toolBuf.current += fragment;
        setToolCallRaw(toolBuf.current);

        if (toggles.toolCallFragments) {
          // Try to parse the accumulated JSON — resolve when it's complete
          try {
            const parsed = JSON.parse(toolBuf.current);
            setToolCallResolved({
              tool: parsed.tool || parsed.name || "unknown",
              params: parsed.params || parsed.arguments || {},
            });
          } catch {
            // Still accumulating — not parseable yet, that's expected
          }
        }
      },

      onError: (message: string) => {
        if (toggles.midStreamError) {
          setError(message);
          setStatus("error");
        } else {
          // Silent swallow — stream just stops with no indication (the bad path)
          setStatus("done");
        }
        cleanup();
      },

      onDone: () => {
        setStatus("done");
        // Final flush
        setDisplayText(textBuf.current);
        setThinkingText(thinkingBuf.current);
        setMetrics(m => ({
          ...m,
          totalTokens: totalTokensRef.current,
          elapsedMs: performance.now() - startTimeRef.current,
        }));
        cleanup();
      },

      onAborted: () => {
        setStatus("aborted");
        setDisplayText(textBuf.current);
        setThinkingText(thinkingBuf.current);
        cleanup();
      },
    });

    // Start rAF loop only when NOT in render-storm mode
    if (!toggles.renderStorm) {
      scheduleFlush();
    }

    function cleanup() {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      if (elapsedIntervalRef.current) clearInterval(elapsedIntervalRef.current);
      // Final elapsed
      setMetrics(m => ({ ...m, elapsedMs: performance.now() - startTimeRef.current }));
    }
  }, []);

  return {
    displayText,
    thinkingText,
    metrics,
    status,
    toolCallResolved,
    toolCallRaw,
    error,
    start,
    abort,
  };
}

// ─── Real SSE parser ──────────────────────────────────────────────────────────
// Handles the hard part: chunks from ReadableStream DO NOT align with SSE event
// boundaries. A single chunk might contain half an event, a full event plus the
// start of the next, or multiple complete events. We maintain a buffer across
// chunk reads and extract complete events by splitting on the double-newline
// delimiter that SSE requires between events.
async function consumeStream(
  stream: ReadableStream<Uint8Array>,
  ac: AbortController,
  toggles: ProblemToggles,
  callbacks: {
    onTextToken: (token: string) => void;
    onThinkingToken: (token: string) => void;
    onToolFragment: (fragment: string) => void;
    onError: (message: string) => void;
    onDone: () => void;
    onAborted: () => void;
  }
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  // The SSE buffer persists across chunk reads — critical for split-event handling
  let sseBuf = "";

  try {
    while (true) {
      if (ac.signal.aborted) {
        callbacks.onAborted();
        return;
      }

      const { done, value } = await reader.read();
      if (done) {
        callbacks.onDone();
        return;
      }

      // Decode chunk and append to SSE buffer — may contain partial events
      sseBuf += decoder.decode(value, { stream: true });

      // Split on SSE event delimiter: \n\n separates events
      // We only process complete events; the remainder stays in sseBuf
      const parts = sseBuf.split("\n\n");
      sseBuf = parts.pop() ?? ""; // Last part is incomplete (or empty if chunk ended cleanly)

      for (const part of parts) {
        if (!part.trim()) continue;

        // Extract `data:` line(s) from the event block
        const dataLine = part
          .split("\n")
          .find(line => line.startsWith("data: "));
        if (!dataLine) continue;

        const raw = dataLine.slice(6); // Remove "data: " prefix

        if (raw === "[DONE]") {
          callbacks.onDone();
          return;
        }

        let event: unknown;
        try {
          event = JSON.parse(raw);
        } catch {
          // Malformed JSON in SSE data — skip
          continue;
        }

        const e = event as Record<string, unknown>;
        switch (e.type) {
          case "text_delta":
            callbacks.onTextToken(String(e.text ?? ""));
            break;
          case "thinking_delta":
            callbacks.onThinkingToken(String(e.text ?? ""));
            break;
          case "tool_call_delta":
            callbacks.onToolFragment(String(e.arguments ?? ""));
            break;
          case "error":
            callbacks.onError(String(e.message ?? "Unknown stream error"));
            return;
        }
      }
    }
  } catch (err) {
    if (ac.signal.aborted) {
      callbacks.onAborted();
    } else {
      callbacks.onError(err instanceof Error ? err.message : "Stream read error");
    }
  } finally {
    try { reader.releaseLock(); } catch { /* already released */ }
  }
}
