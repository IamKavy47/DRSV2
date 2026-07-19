import { useEffect, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  loading: boolean;
  autoFocus?: boolean;
  placeholder?: string;
}

export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  loading,
  autoFocus,
  placeholder = "Ask a research question…",
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 240) + "px";
  }, [value]);

  const disabled = loading || !value.trim();

  return (
    <div className="relative flex items-end gap-2 rounded-2xl border border-border bg-card p-2 pl-4 shadow-sm focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-ring transition">
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (!disabled) onSubmit();
          }
        }}
        rows={1}
        placeholder={placeholder}
        className={cn(
          "flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-relaxed placeholder:text-muted-foreground focus:outline-none",
        )}
      />
      {loading ? (
        <Button
          type="button"
          onClick={onStop}
          size="icon"
          variant="secondary"
          className="h-9 w-9 rounded-xl shrink-0"
          aria-label="Stop"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
        </Button>
      ) : (
        <Button
          type="button"
          onClick={onSubmit}
          disabled={disabled}
          size="icon"
          className="h-9 w-9 rounded-xl shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          aria-label="Send"
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
