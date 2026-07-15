"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ThinkingBlockProps {
  text: string;
  isStreaming: boolean;
}

export function ThinkingBlock({ text, isStreaming }: ThinkingBlockProps) {
  const [expanded, setExpanded] = useState(true);

  if (!text) return null;

  return (
    <div className="mb-4 rounded-lg border border-zinc-800 bg-zinc-950">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-zinc-900 transition-colors rounded-lg"
        aria-expanded={expanded}
      >
        <motion.span
          animate={isStreaming ? { opacity: [1, 0.3, 1] } : { opacity: 0.5 }}
          transition={{ duration: 1.2, repeat: isStreaming ? Infinity : 0 }}
          className="text-violet-400 text-xs"
        >
          {isStreaming ? "◈ Thinking..." : "◈ Thinking"}
        </motion.span>
        <span className="text-xs text-zinc-600 ml-auto">{expanded ? "▲" : "▼"}</span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3">
              <pre className="text-xs font-mono text-zinc-600 whitespace-pre-wrap leading-relaxed opacity-60">
                {text}
                {isStreaming && (
                  <motion.span
                    animate={{ opacity: [1, 0] }}
                    transition={{ duration: 0.5, repeat: Infinity }}
                    className="inline-block w-1.5 h-3 bg-violet-600 ml-0.5 align-middle"
                  />
                )}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
