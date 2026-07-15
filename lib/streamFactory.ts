import type { StreamEvent } from "./presets";

export interface StreamFactoryOptions {
  events: StreamEvent[];
  tokensPerSecond: number;
  ttftMs?: number;       // Time-to-first-token delay (simulates prefill latency)
  signal?: AbortSignal;
}

/**
 * Real ReadableStream that emits SSE-formatted text chunks at a configurable rate.
 *
 * Wire format mirrors the Anthropic/OpenAI SSE protocol:
 *   data: {"type":"text_delta","text":"hello"}\n\n
 *   data: [DONE]\n\n
 *
 * The stream is cancellable via AbortSignal. The factory runs entirely in the
 * browser — no fetch, no server.
 */
export function createStream(options: StreamFactoryOptions): ReadableStream<Uint8Array> {
  const { events, tokensPerSecond, ttftMs = 200, signal } = options;
  const encoder = new TextEncoder();
  const delayMs = 1000 / tokensPerSecond;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      // Abort handler: close the stream immediately when signal fires
      const onAbort = () => {
        try { controller.close(); } catch { /* already closed */ }
      };
      signal?.addEventListener("abort", onAbort, { once: true });

      // Heartbeat — Anthropic sends a ping event every ~15s to keep the connection alive
      // We implement it here but skip if stream completes first
      let pingIntervalId: ReturnType<typeof setInterval> | null = null;
      pingIntervalId = setInterval(() => {
        if (signal?.aborted) return;
        try {
          controller.enqueue(encoder.encode("event: ping\ndata: {}\n\n"));
        } catch { /* stream closed */ }
      }, 15_000);

      try {
        // Simulate prefill latency — this is TTFT territory
        await delay(ttftMs, signal);

        for (const event of events) {
          if (signal?.aborted) break;

          const sseChunk = serializeEvent(event);
          controller.enqueue(encoder.encode(sseChunk));

          // Delay between tokens unless it's the done event
          if (event.type !== "done") {
            await delay(delayMs, signal);
          }

          // Stop after error event regardless of remaining events
          if (event.type === "error") break;
        }

        if (!signal?.aborted) {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        }
      } catch (err) {
        if (!isAbortError(err)) {
          controller.error(err);
        }
      } finally {
        if (pingIntervalId) clearInterval(pingIntervalId);
        signal?.removeEventListener("abort", onAbort);
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
}

// ─── Non-streaming variant: deliver all tokens at once after full delay ───────
// The consumer sees a loading spinner for (totalTokens / speed) seconds,
// then gets the entire text in one shot — same content, same total time, radically worse UX.
export function createBatchStream(options: StreamFactoryOptions): ReadableStream<Uint8Array> {
  const { events, tokensPerSecond, ttftMs = 200, signal } = options;
  const encoder = new TextEncoder();
  const totalDelay = ttftMs + (events.length * 1000) / tokensPerSecond;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const onAbort = () => {
        try { controller.close(); } catch { /* already closed */ }
      };
      signal?.addEventListener("abort", onAbort, { once: true });

      try {
        // Simulate the full inference + generation time with a single delay
        await delay(totalDelay, signal);

        if (!signal?.aborted) {
          // Deliver everything at once — the "non-streaming" experience
          for (const event of events) {
            controller.enqueue(encoder.encode(serializeEvent(event)));
            if (event.type === "error") break;
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        }
      } catch (err) {
        if (!isAbortError(err)) controller.error(err);
      } finally {
        signal?.removeEventListener("abort", onAbort);
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function serializeEvent(event: StreamEvent): string {
  if (event.type === "done") return "data: [DONE]\n\n";
  return `data: ${JSON.stringify(event)}\n\n`;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const id = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(id);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}
