"use client";
import type { ProblemToggles } from "../../lib/useStream";

interface ProblemTogglesProps {
  toggles: ProblemToggles;
  onChange: (key: keyof ProblemToggles, value: boolean) => void;
  isStreaming: boolean;
}

const TOGGLE_CONFIG: {
  key: keyof ProblemToggles;
  label: string;
  onDesc: string;
  offDesc: string;
  problem: string;
}[] = [
  {
    key: "partialMarkdown",
    label: "Streaming Markdown",
    problem: "Partial Markdown",
    onDesc: "react-markdown renders incomplete fences gracefully",
    offDesc: "Naive renderer breaks on unclosed ``` fences",
  },
  {
    key: "toolCallFragments",
    label: "Tool Fragment Accumulator",
    problem: "Tool-call fragments",
    onDesc: "Buffer fragments, try-parse, resolve when JSON is complete",
    offDesc: "Raw fragments shown — unparseable and confusing",
  },
  {
    key: "structuredOutput",
    label: "Structured Output Parser",
    problem: "Structured output mid-stream",
    onDesc: "Regex detects resolved key:value pairs incrementally",
    offDesc: "JSON.parse on partial string — always throws until [DONE]",
  },
  {
    key: "midStreamError",
    label: "Mid-Stream Error Handling",
    problem: "Mid-stream errors",
    onDesc: "Error event renders inline ErrorInline with message",
    offDesc: "Error silently swallowed — stream stops, no indication",
  },
  {
    key: "renderStorm",
    label: "Render Storm (OFF = bad)",
    problem: "Render storms",
    onDesc: "setState per token — floods React scheduler, visible jank",
    offDesc: "rAF batching — accumulate in ref, flush at ~60fps",
  },
];

export function ProblemToggles({ toggles, onChange, isStreaming }: ProblemTogglesProps) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3">
        The 5 Hard Problems — Toggle to see the difference
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
        {TOGGLE_CONFIG.map(({ key, label, problem, onDesc, offDesc }) => {
          const isOn = toggles[key];
          const isRenderStorm = key === "renderStorm";
          // Render storm: ON is the BAD path (opposite convention)
          const isBadState = isRenderStorm ? isOn : !isOn;

          return (
            <label
              key={key}
              className={`
                flex items-start gap-3 p-3 rounded-lg border cursor-pointer
                transition-all duration-150
                ${isBadState
                  ? "border-red-900/50 bg-red-950/20 hover:bg-red-950/30"
                  : "border-emerald-900/50 bg-emerald-950/20 hover:bg-emerald-950/30"
                }
                ${isStreaming ? "opacity-60 pointer-events-none" : ""}
              `}
            >
              {/* Toggle switch */}
              <div className="relative flex-shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={isOn}
                  disabled={isStreaming}
                  onChange={e => onChange(key, e.target.checked)}
                />
                <div
                  className={`
                    w-9 h-5 rounded-full transition-colors duration-200
                    ${isOn ? "bg-emerald-600" : "bg-zinc-700"}
                  `}
                >
                  <div
                    className={`
                      absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white
                      shadow transition-transform duration-200
                      ${isOn ? "translate-x-4" : "translate-x-0"}
                    `}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-zinc-200">{label}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    isBadState
                      ? "bg-red-950/60 text-red-400"
                      : "bg-emerald-950/60 text-emerald-400"
                  }`}>
                    {isBadState ? "problem" : "solved"}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                  Problem: <span className="text-zinc-400">{problem}</span>
                </div>
                <div className={`text-xs mt-1 ${isBadState ? "text-red-400/80" : "text-zinc-400"}`}>
                  {isOn ? onDesc : offDesc}
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
