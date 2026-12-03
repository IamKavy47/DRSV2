# DRS Python Backend

FastAPI + LangGraph + Gemini research agent that connects to an existing MCP server for web/wikipedia/arxiv/scraper tools.

> **Note:** This backend is **not** run by Lovable. Copy the `backend/` directory to your own machine and run it locally (or on your infra), then point the frontend at it via **Settings → Backend stream URL**.

## Requirements

- Python 3.12+
- [uv](https://docs.astral.sh/uv/) installed
- A running MCP server exposing research tools at `http://localhost:8000/mcp` (streamable_http)
- `GOOGLE_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey)

## Install & run

```bash
cd backend
uv sync
export GOOGLE_API_KEY=...
export MCP_URL=http://localhost:8000/mcp
export MODEL=gemini-3.5-flash-lite
uv run uvicorn app.main:app --reload --port 8001
```

The frontend connects to `POST http://localhost:8001/api/research/stream` and reads Server-Sent Events.

## Architecture

```
START → Planner → Human Approval → Research Agent → MCP Tools
       → Fact Checker → Reflection → (loop?) → Writer → END
```

- **Planner** — decomposes the query into a structured research plan
- **Human approval** — optional gate (skipped when `auto_approve=true`)
- **Research agent** — calls MCP tools (`web_search`, `wikipedia_search`, `arxiv_search`, `web_scraper`) dynamically discovered from your MCP server; nothing is re-implemented locally
- **Fact checker** — verifies key claims against sources
- **Reflection** — decides whether to loop back to the planner for more research
- **Writer** — synthesizes the final cited report

State is checkpointed with `MemorySaver`; swap to `SqliteSaver` or `PostgresSaver` for persistence.

## Event contract

The stream endpoint emits one JSON object per SSE frame. Shapes match the frontend's `StreamEvent` type in `src/lib/research/types.ts`.

```
data: {"type":"stage","stage":"planner","status":"running"}
data: {"type":"plan","content":"...","requiresApproval":false}
data: {"type":"tool","id":"t1","name":"web_search","status":"running","input":"..."}
data: {"type":"tool","id":"t1","name":"web_search","status":"done","output":"..."}
data: {"type":"citation","citation":{"id":"1","title":"...","url":"...","source":"web"}}
data: {"type":"token","content":"..."}
data: {"type":"done"}
```
