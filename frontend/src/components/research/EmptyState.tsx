import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "Latest breakthroughs in fusion energy",
  "Explain retrieval-augmented generation with sources",
  "Compare Mistral vs Llama 3 for research tasks",
  "State of quantum computing in 2025",
];

export function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-4 text-center">
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm"
      >
        <Sparkles className="h-6 w-6" />
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="mt-5 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
      >
        What should we research today?
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="mt-3 text-[15px] leading-relaxed text-muted-foreground"
      >
        DRS plans a multi-step investigation, searches the web, Wikipedia, and
        arXiv, fact-checks every claim, and writes a cited report.
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mt-8 grid w-full gap-2 sm:grid-cols-2"
      >
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-xl border border-border bg-card px-4 py-3 text-left text-sm text-foreground/90 transition hover:border-primary/40 hover:bg-card/60"
          >
            {s}
          </button>
        ))}
      </motion.div>
    </div>
  );
}
