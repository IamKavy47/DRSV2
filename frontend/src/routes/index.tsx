import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Sidebar } from "@/components/research/Sidebar";
import { ChatArea } from "@/components/research/ChatArea";
import { Toaster } from "@/components/ui/sonner";
import { useHydrated } from "@/lib/research/useHydrated";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DRS — Deep Research Studio" },
      {
        name: "description",
        content:
          "Premium AI research workspace: plan, search, fact-check, and write cited reports with LangGraph and MCP tools.",
      },
      { property: "og:title", content: "DRS — Deep Research Studio" },
      {
        property: "og:description",
        content:
          "A Claude-inspired research app powered by LangGraph, Mistral, and MCP tools.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [collapsed, setCollapsed] = useState(false);
  const hydrated = useHydrated();

  return (
    <div className="flex h-screen w-full bg-background text-foreground">
      {hydrated && (
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      )}
      <main className="relative flex-1 min-w-0">
        <ChatArea />
      </main>
      <Toaster position="top-center" richColors />
    </div>
  );
}
