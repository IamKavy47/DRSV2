import { useState } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Download, FileText } from "lucide-react";
import type { Message } from "@/lib/research/types";
import { Markdown } from "./Markdown";
import { StageTimeline } from "./StageTimeline";
import { ToolIndicator } from "./ToolIndicator";
import { CitationList } from "./CitationCard";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  message: Message;
  onApprovePlan?: () => void;
  onEditPlan?: () => void;
}

export function MessageBubble({ message, onApprovePlan, onEditPlan }: Props) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const copy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  const downloadMd = () => {
    const blob = new Blob([message.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-${message.id.slice(0, 6)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end"
      >
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground shadow-sm">
          <div className="whitespace-pre-wrap text-[15px] leading-relaxed">
            {message.content}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="group space-y-3"
    >
      {message.stages && message.stages.length > 0 && (
        <StageTimeline stages={message.stages} />
      )}

      {message.tools && message.tools.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {message.tools.map((t) => (
            <ToolIndicator key={t.id} tool={t} />
          ))}
        </div>
      )}

      {message.plan && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <FileText className="h-3.5 w-3.5" />
            Research plan
          </div>
          <Markdown content={message.plan} />
          {message.awaitingApproval && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={onApprovePlan}>
                Approve & continue
              </Button>
              <Button size="sm" variant="outline" onClick={onEditPlan}>
                Revise
              </Button>
            </div>
          )}
        </div>
      )}

      {message.content && (
        <div>
          <Markdown content={message.content} />
          {message.streaming && (
            <span className="inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-primary" />
          )}
        </div>
      )}

      {message.citations && <CitationList citations={message.citations} />}

      {!message.streaming && message.content && (
        <div className="flex items-center gap-1 pt-1 opacity-0 group-hover:opacity-100 transition">
          <Button variant="ghost" size="sm" onClick={copy} className="h-8 gap-1.5">
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="text-xs">Copy</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={downloadMd} className="h-8 gap-1.5">
            <Download className="h-3.5 w-3.5" />
            <span className="text-xs">Markdown</span>
          </Button>
        </div>
      )}
    </motion.div>
  );
}
