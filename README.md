# Streaming Response Studio

A production-ready interactive studio for understanding and testing real Server-Sent Events (SSE) streaming in the browser. Built with [Next.js](https://nextjs.org), this project explores the five hard problems of consuming streaming responses: partial markdown rendering, tool call fragments, structured output, mid-stream errors, and render storms.

## Features

- **Real SSE Streaming Consumer** — Implements a complete ReadableStream + SSE parser with production patterns
- **Interactive Problem Simulation** — Toggle between different streaming challenges with real-world examples
- **Performance Metrics** — Track TTFT (Time To First Token), token throughput, and rendering performance
- **Multiple Presets** — Test different streaming scenarios: simple text, markdown, tool calls, structured output
- **Speed Control** — Adjust token-per-second throughput to simulate different network conditions
- **Batch Mode** — Switch between true streaming and batch responses for comparison
- **AbortController Support** — Cancel streams in-flight and observe graceful cleanup
- **Responsive UI** — Dark-themed interface with desktop and mobile layouts

## Getting Started

First, install dependencies and run the development server:

```bash
npm install
npm run dev
```


Open [http://localhost:3000](http://localhost:3000) with your browser to see the interactive studio.

## Project Structure


```
streaming-studio/
├── app/
│   ├── page.tsx                 # Main studio interface
│   ├── layout.tsx               # App layout
│   └── components/
│       ├── StreamCanvas.tsx     # Main streaming output display
│       ├── QueryBar.tsx         # Preset and control panel
│       ├── MetricsPanel.tsx     # Performance metrics display
│       ├── ProblemToggles.tsx   # Problem simulation toggles
│       ├── ThinkingBlock.tsx    # Extended thinking display
│       ├── ToolCallCard.tsx     # Tool call rendering
│       └── AbortButton.tsx      # Stream abort control
├── lib/
│   ├── useStream.ts            # Main streaming hook
│   ├── streamFactory.ts        # Stream creation and SSE parsing
│   └── presets.ts              # Example streaming scenarios
├── package.json
├── tailwind.config.ts
└── next.config.ts
```

## Key Concepts


### TTFT (Time To First Token)
The model's prefill latency — the time before the first token arrives. Streaming reveals this by showing output immediately after prefill completes, improving perceived responsiveness.

### SSE Wire Format

Major providers (OpenAI, Anthropic, Gemini) use Server-Sent Events. Each event is `data: {...}\n\n`. ReadableStream chunks don't align with event boundaries, requiring buffering.

### rAF Batching

Tokens accumulate in a ref and flush to React state on `requestAnimationFrame`. This decouples the 30–80 tok/sec stream rate from the React reconciler, preventing frame drops.

### AbortController

Calling `abort()` stops the stream factory from emitting. Partial text remains visible, and in production, the HTTP request is cancelled, saving GPU time.

## Technologies


- [Next.js 14](https://nextjs.org/) — React framework with SSR and API routes
- [React 18](https://react.dev/) — UI library with hooks
- [TypeScript](https://www.typescriptlang.org/) — Type safety
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first styling
- [Framer Motion](https://www.framer.com/motion/) — Smooth animations
- [React Markdown](https://github.com/remarkjs/react-markdown) — Markdown rendering

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run start` — Start production server
- `npm run lint` — Run ESLint

## Learn More

- [Next.js Documentation](https://nextjs.org/docs) — Learn about Next.js features
- [Web Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API) — Browser streaming primitives
- [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) — SSE specification
