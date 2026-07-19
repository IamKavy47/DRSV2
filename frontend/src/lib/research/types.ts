export type MessageRole = "user" | "assistant";

export type ToolStatus = "running" | "done" | "error";

export interface ToolCall {
  id: string;
  name: string;
  status: ToolStatus;
  input?: string;
  output?: string;
}

export interface Citation {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  source?: string;
}

export type StageName =
  | "planner"
  | "human_approval"
  | "research"
  | "fact_check"
  | "reflection"
  | "writer"
  | "done";

export interface Stage {
  name: StageName;
  label: string;
  status: "pending" | "running" | "done" | "error";
  detail?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  stages?: Stage[];
  tools?: ToolCall[];
  citations?: Citation[];
  streaming?: boolean;
  plan?: string;
  awaitingApproval?: boolean;
}

export interface Thread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

/** Server-Sent Events emitted by the FastAPI backend. */
export type StreamEvent =
  | { type: "stage"; stage: StageName; status: Stage["status"]; detail?: string }
  | { type: "plan"; content: string; requiresApproval?: boolean }
  | { type: "tool"; id: string; name: string; status: ToolStatus; input?: string; output?: string }
  | { type: "token"; content: string }
  | { type: "citation"; citation: Citation }
  | { type: "error"; message: string }
  | { type: "done" };
