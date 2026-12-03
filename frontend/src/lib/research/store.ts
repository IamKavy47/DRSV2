import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Message, Thread } from "./types";

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

interface Settings {
  backendUrl: string;
  model: string;
  autoApprovePlan: boolean;
}

interface ResearchStore {
  threads: Thread[];
  activeThreadId: string | null;
  settings: Settings;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  createThread: (title?: string) => string;
  deleteThread: (id: string) => void;
  renameThread: (id: string, title: string) => void;
  setActive: (id: string | null) => void;
  addMessage: (threadId: string, msg: Message) => void;
  updateMessage: (threadId: string, msgId: string, patch: Partial<Message>) => void;
  patchMessage: (
    threadId: string,
    msgId: string,
    updater: (m: Message) => Message,
  ) => void;
  clearAll: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
}

const defaultSettings: Settings = {
  backendUrl: "http://localhost:8001/api/research/stream",
  model: "gemini-3.5-flash-lite",
  autoApprovePlan: false,
};

export const useResearchStore = create<ResearchStore>()(
  persist(
    (set, get) => ({
      threads: [],
      activeThreadId: null,
      settings: defaultSettings,
      hydrated: false,
      setHydrated: (v) => set({ hydrated: v }),

      createThread: (title = "New research") => {
        const id = uid();
        const now = Date.now();
        const thread: Thread = {
          id,
          title,
          createdAt: now,
          updatedAt: now,
          messages: [],
        };
        set((s) => ({ threads: [thread, ...s.threads], activeThreadId: id }));
        return id;
      },

      deleteThread: (id) =>
        set((s) => {
          const threads = s.threads.filter((t) => t.id !== id);
          const activeThreadId =
            s.activeThreadId === id ? (threads[0]?.id ?? null) : s.activeThreadId;
          return { threads, activeThreadId };
        }),

      renameThread: (id, title) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id === id ? { ...t, title, updatedAt: Date.now() } : t,
          ),
        })),

      setActive: (id) => set({ activeThreadId: id }),

      addMessage: (threadId, msg) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id === threadId
              ? { ...t, messages: [...t.messages, msg], updatedAt: Date.now() }
              : t,
          ),
        })),

      updateMessage: (threadId, msgId, patch) =>
        get().patchMessage(threadId, msgId, (m) => ({ ...m, ...patch })),

      patchMessage: (threadId, msgId, updater) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  messages: t.messages.map((m) => (m.id === msgId ? updater(m) : m)),
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      clearAll: () => set({ threads: [], activeThreadId: null }),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      name: "drs.research.v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        threads: s.threads,
        activeThreadId: s.activeThreadId,
        settings: s.settings,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.settings.model.startsWith("mistral-")) {
          state.updateSettings({ model: defaultSettings.model });
        }
        state?.setHydrated(true);
      },
    },
  ),
);

export const newMessageId = uid;
