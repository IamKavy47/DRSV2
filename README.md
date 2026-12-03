# DRS v2 — Deep Research Studio

[![Repo](https://img.shields.io/badge/DRS_v2-Repository-2b2b2b?style=flat-square&logo=github)](https://github.com/iamkavy47/DRSV2)
[![MCP Server](https://img.shields.io/badge/Custom_MCP_Server-iamkavy47%2Fmcpserver-c96f4a?style=flat-square&logo=github)](https://github.com/iamkavy47/mcpserver)

A premium, Claude-inspired AI research application that runs a multi-step agentic workflow with human-in-the-loop approval, real MCP tool calls, fact-checking, reflection loops, and cited final reports.

> **Ask a question → get a plan → approve it → watch the agent research, verify, reflect, and write a fully cited report — all streamed live.**

---

## ✨ Highlights

- 🧠 **Agentic workflow** built with **LangGraph** (Planner → Human Approval → Research → Fact-check → Reflection → Writer)
- 🔌 **MCP-native** — connects to a [custom MCP server](https://github.com/iamkavy47/mcpserver) exposing `web_search`, `wikipedia_search`, `arxiv_search`, `web_scraper` (tools discovered dynamically, never re-implemented)
- 🧑‍⚖️ **Human-in-the-loop** — approve the plan before the agent spends tokens
- 🔁 **Reflection loop** — the agent decides whether more research is needed and re-plans
- 📚 **Inline citations** with source cards
- ⚡ **Server-Sent Events** streaming of stages, tool calls, tokens, and citations
- 💾 **Local-first history** — Zustand + `localStorage` persistence
- 🎨 **Claude-inspired UI** — warm neutrals, minimalist chat, live stage timeline

---

## 🧱 Tech Stack

**Frontend**
- React 19 + TypeScript + Vite 7
- TanStack Start / Router / Query
- Tailwind CSS v4 + shadcn/ui
- Framer Motion
- Zustand (persisted via `localStorage`)
- Custom SSE parser (`fetch` + `ReadableStream`)

**Backend**
- Python 3.12 + FastAPI + `uv`
- LangGraph (with `MemorySaver` checkpointing + `interrupt()` for HITL)
- LangChain + `langchain-google-genai` (Google Gemini)
- `langchain-mcp-adapters` → `MultiServerMCPClient` over `streamable_http`
- `sse-starlette` for streaming

---

## 🗺️ AI Orchestration Workflow

```mermaid
flowchart TD
    Start([User query]) --> Planner[🧠 Planner<br/>decompose into 4-7 step plan]
    Planner --> Approval{👤 Human Approval<br/>interrupt}
    Approval -- rejected --> End1([abort])
    Approval -- approved --> Research[🔎 Research Agent<br/>ReAct loop over MCP tools]

    Research --> Tools[(🔌 MCP Server)]
    Tools --> W[web_search]
    Tools --> Wiki[wikipedia_search]
    Tools --> Arx[arxiv_search]
    Tools --> Scr[web_scraper]
    W --> Research
    Wiki --> Research
    Arx --> Research
    Scr --> Research

    Research --> FactCheck[✅ Fact Checker<br/>SUPPORTED / PARTIAL / UNSUPPORTED]
    FactCheck --> Reflect[🤔 Reflection<br/>needs_more_research?]
    Reflect -- yes & iter < max --> Planner
    Reflect -- no --> Writer[✍️ Writer<br/>Markdown report + citations]
    Writer --> Done([📄 Final report streamed to UI])

    classDef node fill:#f5efe6,stroke:#c96f4a,stroke-width:1.5px,color:#2b2b2b;
    classDef gate fill:#fff,stroke:#c96f4a,stroke-width:2px,color:#c96f4a;
    classDef tool fill:#eef4ff,stroke:#4a6fc9,color:#1e2a5a;
    class Planner,Research,FactCheck,Reflect,Writer node;
    class Approval gate;
    class W,Wiki,Arx,Scr,Tools tool;
```

### Node responsibilities

| Node | Role | Model temp |
|---|---|---|
| **Planner** | Turns the user's question into a numbered, source-diverse research plan | 0.3 |
| **Human Approval** | `interrupt()` — pauses the graph until the user approves in the UI | — |
| **Research Agent** | `create_react_agent` with dynamically discovered MCP tools; gathers evidence + URLs | 0.2 |
| **Fact Checker** | Rates top claims: SUPPORTED / PARTIAL / UNSUPPORTED | 0.1 |
| **Reflection** | Emits `{"needs_more_research": bool}` — loops back to Planner if gaps remain | 0.0 |
| **Writer** | Synthesizes a cited Markdown report with executive summary + sources | 0.4 |

State is checkpointed with `MemorySaver` — the same `thread_id` resumes after approval.

---

## 📡 Streaming Event Contract

The FastAPI endpoint `POST /api/research/stream` returns `text/event-stream`. Each frame is `data: <json>\n\n`:

```
data: {"type":"stage","stage":"planner","status":"running"}
data: {"type":"plan","content":"...","requiresApproval":true}
data: {"type":"tool","id":"t1","name":"web_search","status":"running","input":"..."}
data: {"type":"tool","id":"t1","name":"web_search","status":"done","output":"..."}
data: {"type":"citation","citation":{"id":"1","title":"...","url":"...","source":"web"}}
data: {"type":"token","content":"..."}
data: {"type":"done"}
```

Frontend types live in `src/lib/research/types.ts`; the parser lives in `src/lib/research/stream.ts`.

---

## 🚀 Getting Started

### 1. Frontend

```bash
npm install
npm run dev            # http://localhost:8080
```

### 2. MCP Server

Clone and start the custom MCP server from [`iamkavy47/mcpserver`](https://github.com/iamkavy47/mcpserver). It exposes the four research tools on `http://localhost:8000/mcp` (streamable_http transport):

- `web_search`
- `wikipedia_search`
- `arxiv_search`
- `web_scraper`

```bash
git clone https://github.com/iamkavy47/mcpserver.git
cd mcpserver
# follow the MCP server's README to start it on port 8000
```

### 3. Backend

```bash
cd backend
uv sync
export GOOGLE_API_KEY=...
export MODEL=gemini-3.5-flash-lite
export MCP_URL=http://localhost:8000/mcp
uv run uvicorn app.main:app --port 8001
```

### 4. Point the frontend at the backend

Open the app → **Settings** → set **Backend stream URL** to `http://localhost:8001` → **Test connection**.

> ⚠️ Same-origin scheme matters. If the frontend is served over HTTPS, the backend must also be HTTPS (use a tunnel like `cloudflared`) or run the frontend locally over HTTP.

---

## 📁 Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS
│   │   ├── config.py            # settings (GOOGLE_API_KEY, MCP_URL, CORS)
│   │   ├── api/research.py      # SSE endpoint + approval resume
│   │   ├── agents/
│   │   │   ├── state.py         # ResearchState (TypedDict)
│   │   │   ├── nodes.py         # planner, research, fact_check, reflection, writer
│   │   │   └── graph.py         # LangGraph assembly + MemorySaver
│   │   ├── mcp/client.py        # MultiServerMCPClient
│   │   └── prompts.py           # system prompts per node
│   ├── pyproject.toml
│   └── README.md
├── src/
│   ├── routes/                  # TanStack Start file-based routing
│   ├── components/research/
│   │   ├── ChatArea.tsx         # orchestrates stream → state
│   │   ├── MessageBubble.tsx    # markdown, stages, tools, citations, approve
│   │   ├── StageTimeline.tsx    # live workflow progress
│   │   ├── ToolIndicator.tsx    # MCP tool chips
│   │   ├── CitationCard.tsx
│   │   ├── Composer.tsx
│   │   ├── Sidebar.tsx
│   │   └── SettingsDialog.tsx
│   └── lib/research/
│       ├── types.ts             # StreamEvent, Message, Thread
│       ├── stream.ts            # SSE parser + simulator fallback
│       └── store.ts             # Zustand + localStorage
└── README.md
```

---

## 🔒 Human-in-the-Loop Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (React)
    participant B as Backend (FastAPI)
    participant G as LangGraph
    participant M as MCP Server

    U->>F: Ask question
    F->>B: POST /api/research/stream {query, thread_id}
    B->>G: astream(query)
    G-->>B: stage=planner, plan=...
    B-->>F: SSE plan (requiresApproval)
    G->>G: interrupt() — paused
    F->>U: Show plan + [Approve] button
    U->>F: Click Approve
    F->>B: POST /api/research/stream {thread_id, resume_approval: true}
    B->>G: Command(resume={approved: true})
    G->>M: tool calls (web/wiki/arxiv/scraper)
    M-->>G: results
    G-->>B: tool events, citations, tokens
    B-->>F: SSE stream
    F->>U: Live report + citations
```

---

## 🧪 Manual Health Checks

```bash
# Backend up?
curl -i http://localhost:8001/health

# Stream endpoint?
curl -N -X POST http://localhost:8001/api/research/stream \
  -H "Content-Type: application/json" \
  -d '{"query":"test","thread_id":"t1"}'

# What port is actually listening?
ss -tlnp | grep -E '8000|8001'
```

---

## 🗺️ Roadmap

- [ ] Swap `MemorySaver` for `SqliteSaver` / `PostgresSaver` for durable threads
- [ ] Multi-user auth + per-user thread history in the cloud
- [ ] Export report as PDF / Notion / Markdown file
- [ ] Configurable model per node (Gemini / Claude / GPT)
- [ ] Tool budgets & cost tracking per run

---

## 📜 License

MIT — build in public, lean in public. 🚀
