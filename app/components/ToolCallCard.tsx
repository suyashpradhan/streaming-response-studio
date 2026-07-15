"use client";
import { motion } from "framer-motion";
import type { ResolvedToolCall } from "../../lib/useStream";

interface ToolCallCardProps {
  resolved: ResolvedToolCall | null;
  raw: string;
  showFragments: boolean; // toggles.toolCallFragments
}

export function ToolCallCard({ resolved, raw, showFragments }: ToolCallCardProps) {
  if (!raw && !resolved) return null;

  if (!showFragments) {
    // Problem mode: show raw fragments — not parseable, confusing
    return (
      <div className="my-3 rounded-lg border border-red-900/50 bg-red-950/30 p-3">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-red-400 text-xs font-mono">⚠ tool_call_delta (raw, unparsed)</span>
        </div>
        <pre className="text-xs font-mono text-red-300 break-all whitespace-pre-wrap leading-relaxed">
          {raw || "…"}
        </pre>
        <p className="mt-2 text-xs text-red-500">
          Toggle "Tool Fragment Accumulator" to accumulate fragments and parse when complete.
        </p>
      </div>
    );
  }

  if (!resolved) {
    // Accumulating — show live fragment buffer
    return (
      <div className="my-3 rounded-lg border border-zinc-700 bg-zinc-900 p-3">
        <div className="flex items-center gap-2 mb-2">
          <motion.span
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="text-amber-400 text-xs font-mono"
          >
            ⟳ accumulating tool_call fragments…
          </motion.span>
        </div>
        <pre className="text-xs font-mono text-zinc-400 break-all whitespace-pre-wrap">
          {raw}
        </pre>
      </div>
    );
  }

  // Resolved — render as a clean tool-call card
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="my-3 rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-emerald-400 text-xs">✓</span>
        <span className="text-emerald-300 text-xs font-mono font-semibold">
          Tool call resolved
        </span>
        <span className="text-zinc-500 text-xs font-mono">→ {resolved.tool}</span>
      </div>
      <div className="space-y-1">
        {Object.entries(resolved.params).map(([k, v]) => (
          <div key={k} className="flex gap-2 text-xs font-mono">
            <span className="text-zinc-500 shrink-0">{k}:</span>
            <span className="text-zinc-200">{JSON.stringify(v)}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
