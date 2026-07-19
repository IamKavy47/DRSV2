import { ExternalLink, Globe, BookOpen, FileText } from "lucide-react";
import type { Citation } from "@/lib/research/types";

function iconFor(source?: string) {
  const s = (source ?? "").toLowerCase();
  if (s.includes("wiki")) return BookOpen;
  if (s.includes("arxiv")) return FileText;
  return Globe;
}

export function CitationList({ citations }: { citations: Citation[] }) {
  if (!citations.length) return null;
  return (
    <div className="mt-4">
      <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Sources
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {citations.map((c) => {
          const Icon = iconFor(c.source);
          const Body = (
            <div className="group h-full rounded-xl border border-border bg-card p-3 transition hover:border-primary/40 hover:bg-card/80">
              <div className="flex items-start gap-2">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <div className="line-clamp-1 text-sm font-medium text-foreground">
                      {c.title}
                    </div>
                    {c.url && (
                      <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
                    )}
                  </div>
                  {c.source && (
                    <div className="text-[11px] text-muted-foreground">
                      {c.source}
                    </div>
                  )}
                  {c.snippet && (
                    <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {c.snippet}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
          return c.url ? (
            <a key={c.id} href={c.url} target="_blank" rel="noreferrer">
              {Body}
            </a>
          ) : (
            <div key={c.id}>{Body}</div>
          );
        })}
      </div>
    </div>
  );
}
