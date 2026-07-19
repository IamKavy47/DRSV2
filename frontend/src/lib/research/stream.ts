import type { StreamEvent } from "./types";

export interface StreamOptions {
  url: string;
  body: unknown;
  signal?: AbortSignal;
  onEvent: (evt: StreamEvent) => void;
  onError?: (err: Error) => void;
  onDone?: () => void;
}

/**
 * POSTs JSON to the backend and parses a Server-Sent Events response.
 * Backend contract: text/event-stream, each frame `data: <json>\n\n`,
 * with StreamEvent shapes defined in ./types.ts.
 */
export async function streamResearch(opts: StreamOptions): Promise<void> {
  try {
    const res = await fetch(opts.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(opts.body),
      signal: opts.signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Backend error ${res.status}: ${res.statusText}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 2);
        if (!frame) continue;

        for (const line of frame.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const evt = JSON.parse(payload) as StreamEvent;
            opts.onEvent(evt);
          } catch (e) {
            console.warn("Bad SSE frame", payload, e);
          }
        }
      }
    }
    opts.onDone?.();
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      opts.onDone?.();
      return;
    }
    opts.onError?.(err as Error);
  }
}

/**
 * Fallback simulated stream when the backend is unreachable — lets the UI
 * work standalone for demos. Emits planner → research → fact-check → writer.
 */
export async function simulateStream(
  query: string,
  onEvent: (e: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const sleep = (ms: number) =>
    new Promise<void>((r, j) => {
      const t = setTimeout(r, ms);
      signal?.addEventListener("abort", () => {
        clearTimeout(t);
        j(new DOMException("aborted", "AbortError"));
      });
    });

  try {
    onEvent({ type: "stage", stage: "planner", status: "running" });
    await sleep(700);
    onEvent({
      type: "plan",
      content: `**Research plan for:** ${query}\n\n1. Gather background context (Wikipedia)\n2. Find recent developments (Web search)\n3. Locate primary sources (arXiv)\n4. Fact-check key claims\n5. Synthesize findings`,
      requiresApproval: false,
    });
    onEvent({ type: "stage", stage: "planner", status: "done" });

    onEvent({ type: "stage", stage: "research", status: "running" });
    const tools = ["wikipedia_search", "web_search", "arxiv_search"];
    for (const name of tools) {
      const id = Math.random().toString(36).slice(2);
      onEvent({ type: "tool", id, name, status: "running", input: query });
      await sleep(600);
      onEvent({
        type: "tool",
        id,
        name,
        status: "done",
        output: `3 results for "${query}"`,
      });
    }
    onEvent({
      type: "citation",
      citation: {
        id: "1",
        title: `Overview of ${query}`,
        url: "https://en.wikipedia.org/",
        source: "Wikipedia",
        snippet: "Background context and definitions.",
      },
    });
    onEvent({ type: "stage", stage: "research", status: "done" });

    onEvent({ type: "stage", stage: "fact_check", status: "running" });
    await sleep(500);
    onEvent({ type: "stage", stage: "fact_check", status: "done" });

    onEvent({ type: "stage", stage: "reflection", status: "running" });
    await sleep(400);
    onEvent({ type: "stage", stage: "reflection", status: "done" });

    onEvent({ type: "stage", stage: "writer", status: "running" });
    const report = `# ${query}\n\nThis is a **simulated** report generated because the backend is not reachable. Configure your FastAPI URL in **Settings** to see real streaming from your LangGraph workflow.\n\n## Key findings\n\n- Point one about ${query}\n- Point two with supporting detail\n- Point three synthesizing sources\n\n## Sources\n\nSee citation cards for source references.`;
    for (const chunk of report.match(/.{1,4}/g) ?? []) {
      onEvent({ type: "token", content: chunk });
      await sleep(15);
    }
    onEvent({ type: "stage", stage: "writer", status: "done" });
    onEvent({ type: "done" });
  } catch (e) {
    if ((e as Error).name !== "AbortError") throw e;
  }
}
