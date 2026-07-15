// Stream event types — mirrors the SSE protocol used by OpenAI/Anthropic APIs
export type StreamEvent =
  | { type: "text_delta"; text: string }
  | { type: "tool_call_delta"; index: number; arguments: string }
  | { type: "thinking_delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

export interface Preset {
  id: string;
  label: string;
  description: string;
  events: StreamEvent[];
}

// ─── Preset 1: Simple text ───────────────────────────────────────────────────
const simpleTextTokens = [
  "Large", " language", " models", " generate", " text", " one", " token",
  " at", " a", " time", ".", " Each", " token", " is", " typically", " a",
  " word", " fragment", ",", " punctuation", ",", " or", " whitespace", ".",
  "\n\n", "The", " autoregressive", " decode", " loop", " runs", " forward",
  " through", " the", " model", " once", " per", " token", ".", " Streaming",
  " exposes", " this", " loop", " directly", " to", " the", " user", ":",
  " you", " see", " tokens", " as", " they", " are", " produced", ",",
  " rather", " than", " waiting", " for", " the", " full", " sequence", ".",
  "\n\n", "This", " is", " why", " the", " first", " token", " appears",
  " quickly", " (", "prefill", " is", " fast", ")", " and", " subsequent",
  " tokens", " arrive", " at", " a", " steady", " rate", ".",
];

// ─── Preset 2: Markdown-heavy (code fences split across chunks) ──────────────
// The code fence ``` arrives in separate chunks — this IS the partial-Markdown problem
const markdownTokens = [
  "Here", " is", " a", " working", " example", " of", " **streaming",
  "-aware", " Markdown", "** rendering", ".\n\n",
  "## The", " Core", " Problem\n\n",
  "When", " a", " code", " fence", " arrives", " split", " across", " chunks",
  ",", " a", " naïve", " renderer", " sees", " orphaned", " backticks", " and",
  " produces", " *broken*", " HTML", ".\n\n",
  // The fence arrives as separate tokens — triggering the partial-Markdown problem
  "```", "type", "script\n",
  "// Real", " streaming", " SSE", " consumer\n",
  "const", " reader", " =", " stream", ".get", "Reader", "()", ";\n",
  "let", " buf", " =", " \"\"", ";\n",
  "while", " (true)", " {\n",
  "  const", " {", " done", ",", " value", " }", " =", " await", " reader", ".read", "()", ";\n",
  "  if", " (done)", " break", ";\n",
  "  buf", " +=", " new", " Text", "Decoder", "().decode", "(value)", ";\n",
  "  // parse", " SSE", " events", " from", " buf\n",
  "}\n",
  "```",
  "\n\n",
  "The", " table", " below", " shows", " **TTFT**", " vs", " total", " time", ":\n\n",
  "| Approach", " | TTFT", " | UX", " |\n",
  "|", "---|", "---|", "---|\n",
  "| Streaming", " | ~200", "ms", " | Responsive", " |\n",
  "| Blocking", " | ~3", "s", " | Dead", " |\n\n",
  "Use", " `react", "-markdown`", " or", " a", " *streaming", "-tolerant*",
  " parser", " to", " handle", " partial", " fences", " gracefully", ".",
];

// ─── Preset 3: Tool call — fragments arrive as partial JSON ──────────────────
const toolCallEvents: StreamEvent[] = [
  ...["I", "'ll", " look", " up", " the", " current", " weather", " for", " you", "."].map(
    (t): StreamEvent => ({ type: "text_delta", text: t })
  ),
  // Tool call JSON arrives as ~8 fragments
  { type: "tool_call_delta", index: 0, arguments: '{"tool"' },
  { type: "tool_call_delta", index: 0, arguments: ':"get_weather' },
  { type: "tool_call_delta", index: 0, arguments: '","params":{' },
  { type: "tool_call_delta", index: 0, arguments: '"location"' },
  { type: "tool_call_delta", index: 0, arguments: ':"San Francisco' },
  { type: "tool_call_delta", index: 0, arguments: ', CA","unit"' },
  { type: "tool_call_delta", index: 0, arguments: ':"celsius"' },
  { type: "tool_call_delta", index: 0, arguments: '}}' },
  // After tool resolves, text continues
  ...["Based", " on", " the", " tool", " result", ",", " the", " temperature",
    " in", " San", " Francisco", " is", " currently", " **18°C**", " with",
    " partly", " cloudy", " skies", " and", " a", " gentle", " breeze", " from",
    " the", " west", ".",
  ].map((t): StreamEvent => ({ type: "text_delta", text: t })),
];

// ─── Preset 4: Structured JSON output ────────────────────────────────────────
// The JSON key-value pairs arrive token by token — keys before values
const structuredOutputTokens = [
  "{", "\n", "  ", '"sentiment"', ":", " ", '"positive"', ",", "\n",
  "  ", '"confidence"', ":", " ", "0", ".", "87", ",", "\n",
  "  ", '"key_phrases"', ":", " ", "[", '"excellent"', ",", " ",
  '"highly", " "recommend"', ",", " ", '"great", " "value"', "]", ",", "\n",
  "  ", '"reasoning"', ":", " ", '"The", " "review", " uses", " consistently',
  " positive", " language", " and", " expresses", " strong", " enthusiasm",
  ' for', " the", " product", ".", " No", " hedging", " or", " negative",
  ' sentiment', " detected", '.', '"', "\n", "}",
];

// ─── Preset 5: Agent thinking ────────────────────────────────────────────────
const agentThinkingEvents: StreamEvent[] = [
  // 40 thinking tokens
  ...[
    "Let", " me", " think", " through", " this", " step", " by", " step", ".",
    " The", " user", " wants", " to", " understand", " streaming", ".",
    " I", " should", " first", " explain", " the", " SSE", " protocol",
    ",", " then", " describe", " the", " TTFT", " metric", ",",
    " and", " finally", " walk", " through", " the", " five",
    " hard", " problems", ".", " I", " need", " a", " tool", " call", ".",
  ].map((t): StreamEvent => ({ type: "thinking_delta", text: t })),
  // Tool call
  { type: "tool_call_delta", index: 0, arguments: '{"tool"' },
  { type: "tool_call_delta", index: 0, arguments: ':"search_docs"' },
  { type: "tool_call_delta", index: 0, arguments: ',"params":{"query"' },
  { type: "tool_call_delta", index: 0, arguments: ':"SSE streaming LLM"}}' },
  // Final answer
  ...[
    "**SSE", " (Server", "-Sent", " Events)**", " is", " the", " universal",
    " transport", " for", " LLM", " streaming", ".", " Every", " major",
    " provider", " —", " OpenAI", ",", " Anthropic", ",", " Google", " —",
    " uses", " it", ".\n\n",
    "The", " wire", " format", " is", " simple", ":\n\n",
    "```\n", "data:", " {\"type", "\":\"text", "_delta", "\",\"text", "\":\"Hello", "\"}\n", "\n", "```",
    "\n\n",
    "Your", " client", " reads", " this", " stream", ",", " parses",
    " each", " `data:", "` line", ",", " and", " appends", " tokens",
    " as", " they", " arrive", ".",
  ].map((t): StreamEvent => ({ type: "text_delta", text: t })),
];

// ─── Preset 6: Mid-stream error ───────────────────────────────────────────────
const midStreamErrorEvents: StreamEvent[] = [
  ...[
    "Starting", " to", " generate", " a", " response", ".", " Everything",
    " looks", " good", " so", " far", ".", " The", " model", " is",
    " running", " inference", " and", " tokens", " are", " flowing",
    " smoothly", " through", " the", " pipeline", ".", " Processing",
    " request", "...",
  ].map((t): StreamEvent => ({ type: "text_delta", text: t })),
  { type: "error", message: "Simulated mid-stream error: upstream model timeout after 1200ms" },
];

export const PRESETS: Preset[] = [
  {
    id: "simple-text",
    label: "Simple Text",
    description: "80 text tokens. Shows TTFT and token rate with nothing else in the way.",
    events: simpleTextTokens.map((t): StreamEvent => ({ type: "text_delta", text: t })),
  },
  {
    id: "markdown-heavy",
    label: "Markdown",
    description: "Code fence arrives across 3+ chunks — triggers the partial-Markdown problem.",
    events: markdownTokens.map((t): StreamEvent => ({ type: "text_delta", text: t })),
  },
  {
    id: "tool-call",
    label: "Tool Call",
    description: "Tool JSON arrives as 8 fragments. Fragment accumulator resolves when parseable.",
    events: toolCallEvents,
  },
  {
    id: "structured-output",
    label: "Structured JSON",
    description: "Keys arrive before values. Live schema panel highlights resolved fields.",
    events: structuredOutputTokens.map((t): StreamEvent => ({ type: "text_delta", text: t })),
  },
  {
    id: "agent-thinking",
    label: "Agent Thinking",
    description: "40 thinking tokens → tool call → 60 final-answer tokens. 2026 UX pattern.",
    events: agentThinkingEvents,
  },
  {
    id: "mid-stream-error",
    label: "Mid-Stream Error",
    description: "30 tokens, then error event. Toggle changes silent-fail vs visible error.",
    events: midStreamErrorEvents,
  },
];
