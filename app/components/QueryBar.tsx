"use client";
import { PRESETS } from "../../lib/presets";

interface QueryBarProps {
  selectedPresetId: string;
  onPresetChange: (id: string) => void;
  speed: number;
  onSpeedChange: (v: number) => void;
  isNonStreaming: boolean;
  onNonStreamingChange: (v: boolean) => void;
  onSend: () => void;
  isStreaming: boolean;
}

export function QueryBar({
  selectedPresetId,
  onPresetChange,
  speed,
  onSpeedChange,
  isNonStreaming,
  onNonStreamingChange,
  onSend,
  isStreaming,
}: QueryBarProps) {
  const preset = PRESETS.find(p => p.id === selectedPresetId);

  return (
    <div className="space-y-3">
      {/* Preset selector */}
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map(p => (
          <button
            key={p.id}
            onClick={() => onPresetChange(p.id)}
            disabled={isStreaming}
            className={`
              px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all
              ${selectedPresetId === p.id
                ? "bg-cyan-500/20 border border-cyan-500/60 text-cyan-300"
                : "bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600"
              }
              ${isStreaming ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
            `}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Preset description */}
      {preset && (
        <p className="text-xs text-zinc-500 font-mono pl-1">
          {preset.description}
        </p>
      )}

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Speed slider */}
        <div className="flex items-center gap-2.5">
          <label className="text-xs text-zinc-500 font-mono whitespace-nowrap">
            Speed
          </label>
          <input
            type="range"
            min={5}
            max={80}
            step={5}
            value={speed}
            disabled={isStreaming}
            onChange={e => onSpeedChange(Number(e.target.value))}
            className="w-28 h-1.5 accent-cyan-500 cursor-pointer disabled:opacity-50"
          />
          <span className="text-xs font-mono text-zinc-300 tabular-nums w-14">
            {speed} tok/s
          </span>
        </div>

        {/* Non-streaming toggle */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <div className="relative">
            <input
              type="checkbox"
              className="sr-only"
              checked={isNonStreaming}
              disabled={isStreaming}
              onChange={e => onNonStreamingChange(e.target.checked)}
            />
            <div className={`w-9 h-5 rounded-full transition-colors ${isNonStreaming ? "bg-amber-600" : "bg-zinc-700"}`}>
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${isNonStreaming ? "translate-x-4" : "translate-x-0"}`} />
            </div>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            Non-streaming
          </span>
          {isNonStreaming && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-amber-950/60 text-amber-400">
              TTFT = full wait
            </span>
          )}
        </label>

        {/* Send button */}
        <button
          onClick={onSend}
          disabled={isStreaming}
          className={`
            ml-auto px-4 py-1.5 rounded-lg text-sm font-mono font-semibold
            transition-all duration-150
            ${isStreaming
              ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
              : "bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm hover:shadow-cyan-500/20 active:scale-95"
            }
          `}
        >
          {isStreaming ? "Streaming…" : "Send →"}
        </button>
      </div>
    </div>
  );
}
