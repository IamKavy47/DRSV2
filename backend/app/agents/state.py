"""LangGraph state — the single source of truth flowing through the graph."""
from __future__ import annotations

from typing import Annotated, Any, TypedDict

from langgraph.graph.message import add_messages


class Citation(TypedDict, total=False):
    id: str
    title: str
    url: str
    snippet: str
    source: str


class ResearchState(TypedDict, total=False):
    query: str
    model: str
    messages: Annotated[list, add_messages]
    plan: str
    plan_approved: bool
    research_notes: list[str]
    citations: list[Citation]
    fact_check: str
    reflection: str
    needs_more_research: bool
    iterations: int
    max_iterations: int
    final_report: str
    tool_events: list[dict[str, Any]]
