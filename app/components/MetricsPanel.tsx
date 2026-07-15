"use client";
import { motion, AnimatePresence } from "framer-motion";
import type { StreamMetrics, StreamStatus } from "../../lib/useStream";

interface MetricsPanelProps {
  metrics: StreamMetrics;
  status: StreamStatus;
  compact?: boolean;
}

export function MetricsPanel({ metrics, status, compact = false }: MetricsPanelProps) {
  const isActive = status === "streaming";

  if (compact) {
    return (
      <div className="flex items-center gap-4 px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg font-mono text-xs">
        <MetricItem
          label="TTFT"
          value={metrics.ttftMs !== null ? `${metrics.ttftMs.toFixed(0)}ms` : "—"}
          pulse={metrics.ttftMs !== null}
          highlight
        />
        <MetricItem
          label="tok/s"
          value={isActive ? metrics.tokensPerSec.toFixed(0) : "—"}
        />
        <MetricItem
          label="tokens"
          value={metrics.totalTokens.toString()}
        />
        <MetricItem
          label="elapsed"
          value={`${(metrics.elapsedMs / 1000).toFixed(1)}s`}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">
        Metrics
      </div>

      <MetricCard
        label="TTFT"
        sublabel="Time to first token"
        value={metrics.ttftMs !== null ? `${metrics.ttftMs.toFixed(0)} ms` : "—"}
        description="Prefill latency — time from send to first token arriving at the client."
        pulse={metrics.ttftMs !== null && status !== "idle"}
        accent
      />

      <MetricCard
        label="tok/s"
        sublabel="Tokens per second"
        value={isActive ? metrics.tokensPerSec.toFixed(1) : status === "idle" ? "—" : metrics.tokensPerSec.toFixed(1)}
        description="Rolling average over last 500ms window. Reflects decode throughput."
      />

      <MetricCard
        label="Tokens"
        sublabel="Total tokens"
        value={metrics.totalTokens.toString()}
        description="Cumulative tokens received. Each SSE text_delta = 1 token."
      />

      <MetricCard
        label="Elapsed"
        sublabel="Wall-clock time"
        value={`${(metrics.elapsedMs / 1000).toFixed(2)}s`}
        description="Total time since the request was sent. Includes TTFT + decode time."
      />

      {/* Status indicator */}
      <div className="mt-2 pt-3 border-t border-zinc-800">
        <div className="flex items-center gap-2">
          <StatusDot status={status} />
          <span className="text-xs font-mono text-zinc-400">
            {statusLabel(status)}
          </span>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  sublabel,
  value,
  description,
  pulse = false,
  accent = false,
}: {
  label: string;
  sublabel: string;
  value: string;
  description: string;
  pulse?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-1">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
          {label}
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={value}
            initial={{ opacity: 0.4, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-lg font-mono font-semibold tabular-nums ${
              accent ? "text-cyan-400" : "text-zinc-100"
            }`}
          >
            {value}
            {pulse && (
              <motion.span
                className="inline-block ml-1 w-1.5 h-1.5 rounded-full bg-cyan-400 align-middle"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
            )}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="text-[10px] text-zinc-600 leading-snug">{description}</div>
    </div>
  );
}

function MetricItem({
  label,
  value,
  pulse = false,
  highlight = false,
}: {
  label: string;
  value: string;
  pulse?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-zinc-600">{label}</span>
      <span className={`font-semibold tabular-nums ${highlight ? "text-cyan-400" : "text-zinc-200"}`}>
        {value}
      </span>
      {pulse && (
        <motion.span
          className="inline-block w-1 h-1 rounded-full bg-cyan-400"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      )}
    </div>
  );
}

function StatusDot({ status }: { status: StreamStatus }) {
  const colors: Record<StreamStatus, string> = {
    idle: "bg-zinc-600",
    streaming: "bg-emerald-400",
    done: "bg-zinc-500",
    error: "bg-red-500",
    aborted: "bg-amber-500",
  };
  return (
    <span className="relative flex h-2 w-2">
      {status === "streaming" && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
      )}
      <span className={`relative inline-flex rounded-full h-2 w-2 ${colors[status]}`} />
    </span>
  );
}

function statusLabel(status: StreamStatus): string {
  switch (status) {
    case "idle": return "Ready";
    case "streaming": return "Streaming...";
    case "done": return "Complete";
    case "error": return "Stream error";
    case "aborted": return "Aborted";
  }
}
