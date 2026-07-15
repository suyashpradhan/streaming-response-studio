"use client";
import { useState, useCallback } from "react";
import { PRESETS } from "../lib/presets";
import { createStream, createBatchStream } from "../lib/streamFactory";
import { useStream, type ProblemToggles } from "../lib/useStream";
import { QueryBar } from "./components/QueryBar";
import { StreamCanvas } from "./components/StreamCanvas";
import { MetricsPanel } from "./components/MetricsPanel";
import { ProblemToggles as ProblemTogglesPanel } from "./components/ProblemToggles";
import { AbortButton } from "./components/AbortButton";

const DEFAULT_TOGGLES: ProblemToggles = {
  partialMarkdown: true,
  toolCallFragments: true,
  structuredOutput: true,
  midStreamError: true,
  renderStorm: false,
};

export default function StreamStudioPage() {
  const [selectedPresetId, setSelectedPresetId] = useState("simple-text");
  const [speed, setSpeed] = useState(20);
  const [isNonStreaming, setIsNonStreaming] = useState(false);
  const [toggles, setToggles] = useState<ProblemToggles>(DEFAULT_TOGGLES);

  const {
    displayText,
    thinkingText,
    metrics,
    status,
    toolCallResolved,
    toolCallRaw,
    error,
    start,
    abort,
  } = useStream();

  const isStreaming = status === "streaming";

  const handleSend = useCallback(() => {
    const preset = PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset) return;

    const ac = new AbortController();

    const stream = isNonStreaming
      ? createBatchStream({
          events: preset.events,
          tokensPerSecond: speed,
          signal: ac.signal,
        })
      : createStream({
          events: preset.events,
          tokensPerSecond: speed,
          signal: ac.signal,
        });

    start(stream, toggles);
  }, [selectedPresetId, speed, isNonStreaming, toggles, start]);

  const handleToggleChange = useCallback(
    (key: keyof ProblemToggles, value: boolean) => {
      setToggles((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold font-mono tracking-tight">
            Streaming Response Studio
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Real SSE streaming consumer · five hard problems ·
            production-quality implementation
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-[10px] font-mono text-zinc-600">
          <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
            ReadableStream
          </span>
          <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
            SSE parser
          </span>
          <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
            rAF batching
          </span>
          <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
            AbortController
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-5 space-y-4">
        {/* Compact metrics on mobile */}
        <div className="lg:hidden">
          <MetricsPanel metrics={metrics} status={status} compact />
        </div>

        {/* Query bar */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <QueryBar
            selectedPresetId={selectedPresetId}
            onPresetChange={setSelectedPresetId}
            speed={speed}
            onSpeedChange={setSpeed}
            isNonStreaming={isNonStreaming}
            onNonStreamingChange={setIsNonStreaming}
            onSend={handleSend}
            isStreaming={isStreaming}
          />
        </section>

        {/* Main layout: canvas + sidebar */}
        <div className="flex gap-4 items-start">
          {/* Stream canvas */}
          <div className="flex-1 min-w-0">
            <div className="relative">
              <StreamCanvas
                text={displayText}
                thinkingText={thinkingText}
                status={status}
                error={error}
                toolCallResolved={toolCallResolved}
                toolCallRaw={toolCallRaw}
                toggles={toggles}
                presetId={selectedPresetId}
                isNonStreaming={isNonStreaming}
              />
              <AbortButton visible={isStreaming} onAbort={abort} />
            </div>
          </div>

          {/* Metrics sidebar (desktop only) */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <MetricsPanel metrics={metrics} status={status} />
            </div>
          </aside>
        </div>

        {/* Problem toggles */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <ProblemTogglesPanel
            toggles={toggles}
            onChange={handleToggleChange}
            isStreaming={isStreaming}
          />
        </section>

        {/* Concepts panel */}
        <ConceptsPanel />
      </main>
    </div>
  );
}

function ConceptsPanel() {
  return (
    <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
      <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3">
        How streaming works
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            title: "TTFT = prefill latency",
            body: "The model runs a forward pass over your entire prompt before generating token 1. TTFT measures this. Streaming cuts perceived latency by exposing the decode loop immediately after prefill.",
          },
          {
            title: "SSE wire format",
            body: "Every major provider (OpenAI, Anthropic, Gemini) uses Server-Sent Events. Each event is data: {…}\\n\\n. Chunks from ReadableStream don't align with event boundaries — the consumer must buffer.",
          },
          {
            title: "AbortController",
            body: "Calling abort() signals the stream factory to stop emitting. Partial text stays visible. In production, this cancels the HTTP request, saving GPU time and reducing costs.",
          },
          {
            title: "rAF batching",
            body: "Accumulate tokens in a ref, flush to state on requestAnimationFrame. Decouples the 30–80 tok/sec stream rate from React reconciler. Without this, you flood the scheduler and drop frames.",
          },
        ].map(({ title, body }) => (
          <div key={title} className="space-y-1.5">
            <div className="text-xs font-semibold text-zinc-300">{title}</div>
            <p className="text-xs text-zinc-500 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
