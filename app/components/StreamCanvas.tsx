"use client";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";
import type { StreamStatus, ResolvedToolCall, ProblemToggles } from "../../lib/useStream";
import { ThinkingBlock } from "./ThinkingBlock";
import { ToolCallCard } from "./ToolCallCard";

interface StreamCanvasProps {
  text: string;
  thinkingText: string;
  status: StreamStatus;
  error: string | null;
  toolCallResolved: ResolvedToolCall | null;
  toolCallRaw: string;
  toggles: ProblemToggles;
  presetId: string;
  isNonStreaming: boolean;
}

export function StreamCanvas({
  text,
  thinkingText,
  status,
  error,
  toolCallResolved,
  toolCallRaw,
  toggles,
  presetId,
  isNonStreaming,
}: StreamCanvasProps) {
  const isStreaming = status === "streaming";
  const isEmpty = !text && !thinkingText && !toolCallRaw && !error;

  return (
    <div className="relative min-h-[320px] bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden">

      {/* Non-streaming loading state */}
      {isNonStreaming && isStreaming && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950 z-10">
          <motion.div
            className="w-8 h-8 rounded-full border-2 border-zinc-700 border-t-cyan-400"
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
          />
          <p className="text-zinc-500 text-sm font-mono">Waiting for complete response…</p>
          <p className="text-zinc-700 text-xs">Non-streaming: TTFT = full generation time</p>
        </div>
      )}

      {/* Empty/idle state */}
      {isEmpty && status === "idle" && (
        <div className="flex flex-col items-center justify-center h-[320px] gap-2 text-center px-8">
          <div className="text-zinc-700 text-4xl">⌁</div>
          <p className="text-zinc-600 text-sm">
            Select a preset and click <span className="text-zinc-400 font-mono">Send</span> to stream
          </p>
          <p className="text-zinc-700 text-xs mt-1">
            Tokens will appear here as the stream arrives
          </p>
        </div>
      )}

      {/* Main content */}
      <div className="p-5 pb-10">
        {/* Thinking block — appears above the main response */}
        {thinkingText && (
          <ThinkingBlock
            text={thinkingText}
            isStreaming={isStreaming && !text}
          />
        )}

        {/* Tool call card — between thinking and response */}
        {(toolCallRaw || toolCallResolved) && (
          <ToolCallCard
            resolved={toolCallResolved}
            raw={toolCallRaw}
            showFragments={toggles.toolCallFragments}
          />
        )}

        {/* Main text rendering — the partial-Markdown problem lives here */}
        {text && (
          <div className="prose prose-invert prose-sm max-w-none
            prose-code:text-cyan-300 prose-code:bg-zinc-900 prose-code:px-1 prose-code:py-0.5 prose-code:rounded
            prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800
            prose-headings:text-zinc-100
            prose-strong:text-zinc-100
            prose-a:text-cyan-400">
            {toggles.partialMarkdown ? (
              // GOOD PATH: react-markdown handles partial fences gracefully
              // It can render incomplete code blocks without breaking the output
              <ReactMarkdown>{text}</ReactMarkdown>
            ) : (
              // BAD PATH (partial-Markdown problem): naive renderer
              // We detect if there's an unclosed fence and warn
              <NaiveMarkdownRenderer text={text} />
            )}
          </div>
        )}

        {/* Structured output panel */}
        {presetId === "structured-output" && text && (
          <StructuredOutputPanel text={text} enabled={toggles.structuredOutput} />
        )}

        {/* Streaming cursor */}
        {isStreaming && text && !isNonStreaming && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="inline-block w-0.5 h-4 bg-zinc-400 ml-0.5 align-text-bottom"
            aria-hidden
          />
        )}

        {/* Mid-stream error inline */}
        {error && (
          <ErrorInline
            message={error}
            tokenCount={text.split(" ").length}
          />
        )}

        {/* Aborted badge */}
        {status === "aborted" && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-2 py-1 bg-amber-950/50 border border-amber-800/50 rounded text-xs font-mono text-amber-400">
            ✕ Generation stopped
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Naive renderer — demonstrates the partial-Markdown problem ───────────────
// When the toggle is OFF, we do a basic string replacement. Unclosed code fences
// cause broken output: the backticks render as literal text, disrupting layout.
function NaiveMarkdownRenderer({ text }: { text: string }) {
  // Count backtick-fence occurrences to detect unclosed fences
  const fenceCount = (text.match(/```/g) || []).length;
  const hasUnclosedFence = fenceCount % 2 !== 0;

  // Very basic markdown: just replace **bold** and newlines
  const naive = text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code class="text-cyan-300 bg-zinc-900 px-1 rounded">$1</code>')
    .replace(/\n/g, "<br>");

  return (
    <div>
      {hasUnclosedFence && (
        <div className="mb-2 px-2 py-1.5 bg-red-950/40 border border-red-800/40 rounded text-xs text-red-400 font-mono">
          ⚠ Partial fence detected — naive renderer cannot handle this. Enable "Streaming Markdown" to fix.
        </div>
      )}
      <div
        className="text-zinc-300 text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: naive }}
      />
    </div>
  );
}

// ─── Structured output panel ──────────────────────────────────────────────────
// When enabled: scan the partial JSON for complete key:value pairs and highlight
// When disabled: try JSON.parse (it throws) and show the parse error
const EXPECTED_KEYS = ["sentiment", "confidence", "key_phrases", "reasoning"];

function StructuredOutputPanel({ text, enabled }: { text: string; enabled: boolean }) {
  if (!enabled) {
    // BAD PATH: try to JSON.parse the partial string — it'll throw
    let parseError = null;
    try {
      JSON.parse(text);
    } catch (e) {
      parseError = e instanceof Error ? e.message : "JSON parse error";
    }

    return (
      <div className="mt-4 rounded-lg border border-red-900/40 bg-red-950/20 p-3">
        <div className="text-xs font-mono text-red-500 mb-1">JSON.parse(partial) →</div>
        {parseError ? (
          <div className="text-xs font-mono text-red-400">{parseError}</div>
        ) : (
          <div className="text-xs text-emerald-400">✓ Parse succeeded (stream complete)</div>
        )}
        <p className="text-xs text-red-600 mt-2">
          Enable "Structured Output Parser" to detect fields incrementally instead.
        </p>
      </div>
    );
  }

  // GOOD PATH: scan for complete "key": value pairs via regex
  const resolved: Record<string, string> = {};
  const kvPattern = /"(\w+)"\s*:\s*("(?:[^"\\]|\\.)*"|\d+(?:\.\d+)?|\[[^\]]*\])/g;
  let match;
  while ((match = kvPattern.exec(text)) !== null) {
    resolved[match[1]] = match[2];
  }

  return (
    <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 p-3">
      <div className="text-xs font-mono text-zinc-500 mb-2 uppercase tracking-widest">
        Live schema panel
      </div>
      <div className="space-y-1.5">
        {EXPECTED_KEYS.map(key => {
          const value = resolved[key];
          return (
            <div key={key} className="flex items-start gap-2 text-xs font-mono">
              <span className={`shrink-0 w-3 ${value ? "text-emerald-400" : "text-zinc-700"}`}>
                {value ? "✓" : "○"}
              </span>
              <span className={value ? "text-zinc-300" : "text-zinc-600"}>
                {key}
              </span>
              {value && (
                <span className="text-cyan-400 truncate">{value}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ErrorInline — shown mid-stream when error event arrives ─────────────────
function ErrorInline({ message, tokenCount }: { message: string; tokenCount: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 flex items-start gap-3 px-3 py-3 bg-red-950/40 border border-red-800/60 rounded-lg"
    >
      <span className="text-red-400 text-sm shrink-0" aria-label="Error">⚡</span>
      <div className="space-y-0.5">
        <div className="text-red-300 text-xs font-mono font-semibold">
          Stream error at token ~{tokenCount}
        </div>
        <div className="text-red-400/80 text-xs font-mono">{message}</div>
        <div className="text-zinc-600 text-xs mt-1">
          Toggle "Mid-Stream Error Handling" off to see silent failure instead.
        </div>
      </div>
    </motion.div>
  );
}
