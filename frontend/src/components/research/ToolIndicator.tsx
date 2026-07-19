import { motion } from "framer-motion";
import { Check, Loader2, AlertCircle, Globe, BookOpen, FileText, Search } from "lucide-react";
import type { ToolCall } from "@/lib/research/types";
import { cn } from "@/lib/utils";

function iconFor(name: string) {
  if (name.includes("web")) return Globe;
  if (name.includes("wiki")) return BookOpen;
  if (name.includes("arxiv") || name.includes("paper")) return FileText;
  return Search;
}

function label(name: string) {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ToolIndicator({ tool }: { tool: ToolCall }) {
  const Icon = iconFor(tool.name);
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
        tool.status === "running" &&
          "border-primary/30 bg-primary/5 text-foreground",
        tool.status === "done" &&
          "border-border bg-muted text-muted-foreground",
        tool.status === "error" &&
          "border-destructive/30 bg-destructive/5 text-destructive",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="font-medium">{label(tool.name)}</span>
      {tool.status === "running" && (
        <Loader2 className="h-3 w-3 animate-spin text-primary" />
      )}
      {tool.status === "done" && <Check className="h-3 w-3 text-primary" />}
      {tool.status === "error" && <AlertCircle className="h-3 w-3" />}
    </motion.div>
  );
}
