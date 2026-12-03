"""LangGraph nodes: planner, human_approval, research, fact_check, reflection, writer."""
from __future__ import annotations

import json
import uuid
from typing import Any

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.prebuilt import create_react_agent
from langgraph.types import interrupt

from app.agents.state import Citation, ResearchState
from app.config import settings
from app.mcp.client import get_mcp_tools
from app.prompts import (
    FACT_CHECKER_SYSTEM,
    PLANNER_SYSTEM,
    REFLECTION_SYSTEM,
    RESEARCHER_SYSTEM,
    WRITER_SYSTEM,
)


def _llm(
    temperature: float = 0.2, model: str | None = None
) -> ChatGoogleGenerativeAI:
    return ChatGoogleGenerativeAI(
        model=model or settings.model,
        temperature=temperature,
        google_api_key=settings.google_api_key,
    )


async def planner_node(state: ResearchState) -> dict[str, Any]:
    llm = _llm(0.3, state.get("model"))
    resp = await llm.ainvoke(
        [
            SystemMessage(content=PLANNER_SYSTEM),
            HumanMessage(content=state["query"]),
        ]
    )
    return {
        "plan": resp.content,
        "iterations": state.get("iterations", 0),
        "max_iterations": state.get("max_iterations", 2),
        "tool_events": [
            {"type": "plan", "content": resp.content, "requiresApproval": True}
        ],
    }


async def human_approval_node(state: ResearchState) -> dict[str, Any]:
    """Human-in-the-loop gate. Frontend can auto-approve to bypass."""
    if state.get("plan_approved"):
        return {}
    decision = interrupt(
        {"kind": "plan_approval", "plan": state.get("plan", "")}
    )
    return {"plan_approved": bool(decision.get("approved", True))}


async def research_node(state: ResearchState) -> dict[str, Any]:
    tools = await get_mcp_tools()
    llm = _llm(0.2, state.get("model"))
    agent = create_react_agent(llm, tools)

    prompt = (
        f"Research plan:\n{state.get('plan', '')}\n\n"
        f"Original question: {state['query']}\n\n"
        "Execute the plan using the available MCP tools and produce evidence "
        "notes with source URLs."
    )
    result = await agent.ainvoke(
        {"messages": [SystemMessage(content=RESEARCHER_SYSTEM), HumanMessage(content=prompt)]}
    )

    notes_msgs = [m for m in result["messages"] if isinstance(m, AIMessage)]
    notes = notes_msgs[-1].content if notes_msgs else ""

    citations: list[Citation] = []
    tool_events: list[dict[str, Any]] = []
    for m in result["messages"]:
        if isinstance(m, AIMessage) and getattr(m, "tool_calls", None):
            for call in m.tool_calls:
                tool_events.append(
                    {
                        "type": "tool",
                        "id": call.get("id", str(uuid.uuid4())),
                        "name": call.get("name", "tool"),
                        "status": "running",
                        "input": json.dumps(call.get("args", {}))[:400],
                    }
                )
        if isinstance(m, ToolMessage):
            content_str = str(m.content)[:600]
            tool_events.append(
                {
                    "type": "tool",
                    "id": getattr(m, "tool_call_id", str(uuid.uuid4())),
                    "name": getattr(m, "name", "tool"),
                    "status": "done",
                    "output": content_str,
                }
            )
            for url in _extract_urls(str(m.content))[:3]:
                citations.append(
                    Citation(
                        id=str(uuid.uuid4())[:8],
                        title=url,
                        url=url,
                        source=getattr(m, "name", "web"),
                    )
                )

    return {
        "research_notes": [*state.get("research_notes", []), notes],
        "citations": [*state.get("citations", []), *citations],
        "tool_events": tool_events,
    }


def _extract_urls(text: str) -> list[str]:
    import re

    return re.findall(r"https?://[^\s)\"'<>]+", text)


async def fact_check_node(state: ResearchState) -> dict[str, Any]:
    llm = _llm(0.1, state.get("model"))
    notes = "\n\n".join(state.get("research_notes", []))
    resp = await llm.ainvoke(
        [
            SystemMessage(content=FACT_CHECKER_SYSTEM),
            HumanMessage(content=f"Notes:\n{notes}"),
        ]
    )
    return {"fact_check": resp.content}


async def reflection_node(state: ResearchState) -> dict[str, Any]:
    llm = _llm(0, state.get("model"))
    iterations = state.get("iterations", 0) + 1
    max_iter = state.get("max_iterations", 2)

    resp = await llm.ainvoke(
        [
            SystemMessage(content=REFLECTION_SYSTEM),
            HumanMessage(
                content=(
                    f"Plan:\n{state.get('plan', '')}\n\n"
                    f"Notes:\n{state.get('research_notes', [])}\n\n"
                    f"Fact-check:\n{state.get('fact_check', '')}\n\n"
                    f"Iteration {iterations} of {max_iter}."
                )
            ),
        ]
    )
    needs_more = False
    try:
        parsed = json.loads(str(resp.content).strip().strip("`"))
        needs_more = bool(parsed.get("needs_more_research")) and iterations < max_iter
    except (ValueError, TypeError):
        needs_more = False

    return {
        "reflection": resp.content,
        "iterations": iterations,
        "needs_more_research": needs_more,
    }


async def writer_node(state: ResearchState) -> dict[str, Any]:
    llm = _llm(0.4, state.get("model"))
    notes = "\n\n".join(state.get("research_notes", []))
    cites = state.get("citations", [])
    cites_text = "\n".join(
        f"[{i + 1}] {c.get('title', '')} — {c.get('url', '')}"
        for i, c in enumerate(cites)
    )

    resp = await llm.ainvoke(
        [
            SystemMessage(content=WRITER_SYSTEM),
            HumanMessage(
                content=(
                    f"Question: {state['query']}\n\n"
                    f"Notes:\n{notes}\n\n"
                    f"Fact-check:\n{state.get('fact_check', '')}\n\n"
                    f"Citations:\n{cites_text}"
                )
            ),
        ]
    )
    return {"final_report": resp.content}


def should_continue(state: ResearchState) -> str:
    return "planner" if state.get("needs_more_research") else "writer"
