import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  MessageSquareText,
  Settings2,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
} from "lucide-react";
import { useResearchStore } from "@/lib/research/store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SettingsDialog } from "./SettingsDialog";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: Props) {
  const threads = useResearchStore((s) => s.threads);
  const activeThreadId = useResearchStore((s) => s.activeThreadId);
  const setActive = useResearchStore((s) => s.setActive);
  const createThread = useResearchStore((s) => s.createThread);
  const deleteThread = useResearchStore((s) => s.deleteThread);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 64 : 280 }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className="flex h-full flex-col border-r border-border bg-sidebar text-sidebar-foreground overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between h-14 px-3 shrink-0">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <motion.div
              key="brand"
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -4 }}
              className="flex items-center gap-2 pl-1"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-serif text-[15px] font-semibold tracking-tight">
                DRS Research
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onToggle}
          aria-label={collapsed ? "Open sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* New research */}
      <div className="px-3 pb-2">
        <Button
          onClick={() => createThread()}
          className={cn(
            "w-full justify-start gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm",
            collapsed && "justify-center px-0",
          )}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && <span>New research</span>}
        </Button>
      </div>

      {/* Threads */}
      <div className="flex-1 overflow-y-auto px-2 pt-2">
        {!collapsed && threads.length > 0 && (
          <div className="px-2 pb-2 text-[11px] uppercase tracking-wider text-muted-foreground/80">
            Recent
          </div>
        )}
        <ul className="space-y-0.5">
          {threads.map((t) => {
            const active = t.id === activeThreadId;
            return (
              <li key={t.id}>
                <div
                  className={cn(
                    "group flex items-center rounded-lg transition-colors",
                    active
                      ? "bg-sidebar-accent"
                      : "hover:bg-sidebar-accent/60",
                  )}
                >
                  <button
                    onClick={() => setActive(t.id)}
                    className={cn(
                      "flex flex-1 min-w-0 items-center gap-2.5 px-2.5 py-2 text-left text-sm",
                      collapsed && "justify-center",
                    )}
                    title={t.title}
                  >
                    <MessageSquareText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    {!collapsed && (
                      <span className="truncate text-foreground/90">{t.title}</span>
                    )}
                  </button>
                  {!collapsed && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteThread(t.id);
                      }}
                      className="mr-1 p-1.5 rounded-md opacity-0 group-hover:opacity-100 hover:bg-background text-muted-foreground hover:text-destructive transition"
                      aria-label="Delete thread"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {!collapsed && threads.length === 0 && (
          <div className="px-2 py-6 text-xs text-muted-foreground">
            No conversations yet. Start your first research.
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-sidebar-border p-2">
        <button
          onClick={() => setSettingsOpen(true)}
          className={cn(
            "w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm hover:bg-sidebar-accent transition",
            collapsed && "justify-center",
          )}
        >
          <Settings2 className="h-4 w-4 text-muted-foreground" />
          {!collapsed && <span>Settings</span>}
        </button>
        <div
          className={cn(
            "mt-1 flex items-center gap-2.5 px-2.5 py-2",
            collapsed && "justify-center",
          )}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-semibold">
            YO
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">Your workspace</div>
              <div className="text-[11px] text-muted-foreground truncate">
                Local research
              </div>
            </div>
          )}
        </div>
      </div>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </motion.aside>
  );
}
