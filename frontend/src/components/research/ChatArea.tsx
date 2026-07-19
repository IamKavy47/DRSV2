import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useResearchStore, newMessageId } from "@/lib/research/store";
import type { Message, Stage, StageName } from "@/lib/research/types";
import { streamResearch, simulateStream } from "@/lib/research/stream";
import { MessageBubble } from "./MessageBubble";
import { Composer } from "./Composer";
import { EmptyState } from "./EmptyState";
import { toast } from "sonner";

const STAGE_LABELS: Record<StageName, string> = {
  planner: "Planning research",
  human_approval: "Awaiting approval",
  research: "Researching",
  fact_check: "Fact-checking",
  reflection: "Reflecting",
  writer: "Writing report",
  done: "Complete",
};

const DEFAULT_STAGES: Stage[] = [
  { name: "planner", label: STAGE_LABELS.planner, status: "pending" },
  { name: "human_approval", label: STAGE_LABELS.human_approval, status: "pending" },
  { name: "research", label: STAGE_LABELS.research, status: "pending" },
  { name: "fact_check", label: STAGE_LABELS.fact_check, status: "pending" },
  { name: "reflection", label: STAGE_LABELS.reflection, status: "pending" },
  { name: "writer", label: STAGE_LABELS.writer, status: "pending" },
];

export function ChatArea() {
  const activeId = useResearchStore((s) => s.activeThreadId);
  const thread = useResearchStore((s) =>
    s.threads.find((t) => t.id === s.activeThreadId),
  );
  const settings = useResearchStore((s) => s.settings);
  const createThread = useResearchStore((s) => s.createThread);
  const addMessage = useResearchStore((s) => s.addMessage);
  const patchMessage = useResearchStore((s) => s.patchMessage);
  const renameThread = useResearchStore((s) => s.renameThread);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const messages = useMemo(() => thread?.messages ?? [], [thread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const runResearch = useCallback(
    async (query: string, options?: { resumeApproval?: boolean; assistantId?: string }) => {
      let threadId = activeId;
      if (!threadId) {
        threadId = createThread(query.slice(0, 60));
      } else if (thread && thread.messages.length === 0) {
        renameThread(threadId, query.slice(0, 60));
      }

      const assistantId = options?.assistantId ?? newMessageId();
      let userMsg: Message | undefined;

      if (options?.resumeApproval) {
        patchMessage(threadId, assistantId, (m) => ({
          ...m,
          awaitingApproval: false,
          streaming: true,
          stages: (m.stages ?? DEFAULT_STAGES).map((s) =>
            s.name === "human_approval"
              ? { ...s, status: "done" }
              : s,
          ),
        }));
      } else {
        userMsg = {
          id: newMessageId(),
          role: "user",
          content: query,
          createdAt: Date.now(),
        };
        addMessage(threadId, userMsg);

        const assistantMsg: Message = {
          id: assistantId,
          role: "assistant",
          content: "",
          createdAt: Date.now(),
          streaming: true,
          stages: DEFAULT_STAGES.map((s) => ({ ...s })),
          tools: [],
          citations: [],
        };
        addMessage(threadId, assistantMsg);
      }

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);

      const historyForBackend = [
        ...(thread?.messages ?? []),
        ...(userMsg ? [userMsg] : []),
      ].map(
        (m) => ({ role: m.role, content: m.content }),
      );

      const useSimulator =
        !settings.backendUrl || settings.backendUrl.startsWith("simulate");

      const onEvent = (evt: import("@/lib/research/types").StreamEvent) => {
        patchMessage(threadId!, assistantId, (m) => {
          switch (evt.type) {
            case "stage": {
              const stages = (m.stages ?? []).map((s) =>
                s.name === evt.stage
                  ? { ...s, status: evt.status, detail: evt.detail }
                  : s,
              );
              return { ...m, stages };
            }
            case "plan":
              return {
                ...m,
                plan: evt.content,
                awaitingApproval: !!evt.requiresApproval,
              };
            case "tool": {
              const tools = m.tools ? [...m.tools] : [];
              const idx = tools.findIndex((t) => t.id === evt.id);
              const next = {
                id: evt.id,
                name: evt.name,
                status: evt.status,
                input: evt.input,
                output: evt.output,
              };
              if (idx >= 0) tools[idx] = { ...tools[idx], ...next };
              else tools.push(next);
              return { ...m, tools };
            }
            case "citation":
              return {
                ...m,
                citations: [...(m.citations ?? []), evt.citation],
              };
            case "token":
              return { ...m, content: m.content + evt.content };
            case "error":
              toast.error(evt.message);
              return { ...m, content: m.content, streaming: false };
            case "done":
              return { ...m, streaming: false };
          }
        });
      };

      const finish = () => {
        patchMessage(threadId!, assistantId, (m) => ({
          ...m,
          streaming: false,
        }));
        setLoading(false);
        abortRef.current = null;
      };

      try {
        if (useSimulator) {
          await simulateStream(query, onEvent, ctrl.signal);
        } else {
          console.info("[research] POST", settings.backendUrl);
          await streamResearch({
            url: settings.backendUrl,
            body: {
              query,
              model: settings.model,
              thread_id: threadId,
              messages: historyForBackend,
              auto_approve: settings.autoApprovePlan,
              resume_approval: !!options?.resumeApproval,
            },
            signal: ctrl.signal,
            onEvent,
            onError: (err) => {
              console.error("[research] backend error:", err, "URL:", settings.backendUrl);
              const msg = err?.message || String(err);
              toast.error(
                `Backend request failed: ${msg}. URL: ${settings.backendUrl}. Check DevTools → Network for the real cause (CORS / connection refused / 500). Open Settings to change the URL or set it to 'simulate' to use the demo stream.`,
                { duration: 10000 },
              );
              patchMessage(threadId!, assistantId, (m) => ({
                ...m,
                streaming: false,
                awaitingApproval: false,
                content:
                  m.content ||
                  `**Could not reach backend** at \`${settings.backendUrl}\`.\n\n\`${msg}\`\n\nOpen the browser DevTools → Network tab and retry to see whether the request was blocked (CORS), refused (backend not running / wrong port), or returned a 4xx/5xx.`,
              }));
              finish();
            },
          });
        }
      } finally {
        if (!ctrl.signal.aborted) finish();
        else finish();
      }

    },
    [
      activeId,
      thread,
      createThread,
      addMessage,
      patchMessage,
      renameThread,
      settings,
    ],
  );

  const stop = () => {
    abortRef.current?.abort();
  };

  const handleSubmit = () => {
    const q = input.trim();
    if (!q) return;
    setInput("");
    void runResearch(q);
  };

  const approvePlan = (message: Message) => {
    if (!thread) return;
    const query = [...thread.messages]
      .reverse()
      .find((m) => m.role === "user")?.content;
    if (!query) return;
    void runResearch(query, { resumeApproval: true, assistantId: message.id });
  };

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <EmptyState onPick={(q) => void runResearch(q)} />
        ) : (
          <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                onApprovePlan={() => approvePlan(m)}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="border-t border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <Composer
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            onStop={stop}
            loading={loading}
            autoFocus
          />
          <div className="mt-2 text-center text-[11px] text-muted-foreground">
            DRS can make mistakes. Verify important information from cited
            sources.
          </div>
        </div>
      </div>
    </div>
  );
}
