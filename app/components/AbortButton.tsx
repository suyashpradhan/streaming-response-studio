"use client";
import { motion, AnimatePresence } from "framer-motion";

interface AbortButtonProps {
  visible: boolean;
  onAbort: () => void;
}

export function AbortButton({ visible, onAbort }: AbortButtonProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="absolute bottom-4 right-4 z-20"
        >
          <button
            onClick={onAbort}
            className="
              flex items-center gap-2 px-3 py-2
              bg-zinc-900/90 backdrop-blur-sm border border-zinc-700
              hover:border-red-700 hover:bg-red-950/40
              rounded-lg text-xs font-mono text-zinc-300 hover:text-red-300
              transition-all duration-150 shadow-lg
              active:scale-95
            "
            aria-label="Stop generation"
          >
            <span className="w-2.5 h-2.5 rounded-sm bg-zinc-500 hover:bg-red-500 flex-shrink-0" />
            Stop
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
