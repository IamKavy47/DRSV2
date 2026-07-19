import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import type { Stage } from "@/lib/research/types";
import { cn } from "@/lib/utils";

export function StageTimeline({ stages }: { stages: Stage[] }) {
  if (!stages.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3">
      <ul className="space-y-1.5">
        {stages.map((s) => (
          <motion.li
            key={s.name}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2.5 text-sm"
          >
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full",
                s.status === "done" && "bg-primary/15 text-primary",
                s.status === "running" && "bg-primary/10 text-primary",
                s.status === "pending" && "bg-muted text-muted-foreground",
                s.status === "error" && "bg-destructive/15 text-destructive",
              )}
            >
              {s.status === "running" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : s.status === "done" ? (
                <Check className="h-3 w-3" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>
            <span
              className={cn(
                "font-medium",
                s.status === "running" && "text-foreground",
                s.status === "done" && "text-muted-foreground",
                s.status === "pending" && "text-muted-foreground/70",
              )}
            >
              {s.label}
            </span>
            {s.detail && (
              <span className="text-xs text-muted-foreground truncate">
                — {s.detail}
              </span>
            )}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
