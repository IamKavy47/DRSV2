"""SSE research stream endpoint."""
from __future__ import annotations

import json
import uuid
from typing import Any, AsyncIterator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from langgraph.types import Command
from pydantic import BaseModel, Field

from app.agents.graph import build_graph
from app.config import settings

router = APIRouter(prefix="/api/research", tags=["research"])


class MessageIn(BaseModel):
    role: str
    content: str


class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    model: str | None = None
    thread_id: str | None = None
    messages: list[MessageIn] = Field(default_factory=list)
    auto_approve: bool = True
    resume_approval: bool = False


def _sse(evt: dict[str, Any]) -> str:
    return f"data: {json.dumps(evt, ensure_ascii=False)}\n\n"


async def _run(req: ResearchRequest) -> AsyncIterator[str]:
    graph = build_graph()
    thread_id = req.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}

    initial_state: dict[str, Any] = {
        "query": req.query,
        "model": req.model or settings.model,
        "plan_approved": req.auto_approve,
        "iterations": 0,
        "max_iterations": 2,
        "research_notes": [],
        "citations": [],
        "tool_events": [],
    }

    stage_map = {
        "planner": "planner",
        "human_approval": "human_approval",
        "research": "research",
        "fact_check": "fact_check",
        "reflection": "reflection",
        "writer": "writer",
    }

    try:
        if req.resume_approval:
            yield _sse({"type": "stage", "stage": "human_approval", "status": "done"})
            stream_input: dict[str, Any] | Command = Command(resume={"approved": True})
        else:
            yield _sse({"type": "stage", "stage": "planner", "status": "running"})
            stream_input = initial_state

        async for chunk in graph.astream(
            stream_input, config=config, stream_mode="updates"
        ):
            for node_name, updates in chunk.items():
                if node_name == "__interrupt__":
                    yield _sse(
                        {
                            "type": "stage",
                            "stage": "human_approval",
                            "status": "running",
                            "detail": "Waiting for approval",
                        }
                    )
                    continue

                if not isinstance(updates, dict):
                    continue

                stage = stage_map.get(node_name)
                if stage and stage != "human_approval":
                    yield _sse({"type": "stage", "stage": stage, "status": "done"})

                for evt in updates.get("tool_events", []) or []:
                    yield _sse(evt)

                if "plan" in updates:
                    yield _sse(
                        {
                            "type": "plan",
                            "content": updates["plan"],
                            "requiresApproval": not req.auto_approve,
                        }
                    )

                for c in updates.get("citations", []) or []:
                    yield _sse({"type": "citation", "citation": c})

                if "final_report" in updates:
                    yield _sse({"type": "stage", "stage": "writer", "status": "running"})
                    for i in range(0, len(updates["final_report"]), 12):
                        yield _sse(
                            {"type": "token", "content": updates["final_report"][i : i + 12]}
                        )
                    yield _sse({"type": "stage", "stage": "writer", "status": "done"})

        # If the graph is interrupted (human approval pending), auto-resume when auto_approve.
        state = graph.get_state(config)
        if state.next and req.auto_approve and not req.resume_approval:
            async for chunk in graph.astream(
                Command(resume={"approved": True}), config=config, stream_mode="updates"
            ):
                for node_name, updates in chunk.items():
                    if node_name == "__interrupt__" or not isinstance(updates, dict):
                        continue
                    stage = stage_map.get(node_name)
                    if stage:
                        yield _sse({"type": "stage", "stage": stage, "status": "done"})
                    for evt in updates.get("tool_events", []) or []:
                        yield _sse(evt)
                    for c in updates.get("citations", []) or []:
                        yield _sse({"type": "citation", "citation": c})
                    if "final_report" in updates:
                        for i in range(0, len(updates["final_report"]), 12):
                            yield _sse(
                                {"type": "token", "content": updates["final_report"][i : i + 12]}
                            )

        yield _sse({"type": "done"})
    except Exception as exc:  # noqa: BLE001
        yield _sse({"type": "error", "message": str(exc)})
        yield _sse({"type": "done"})


@router.post("/stream")
async def research_stream(req: ResearchRequest) -> StreamingResponse:
    return StreamingResponse(_run(req), media_type="text/event-stream")
