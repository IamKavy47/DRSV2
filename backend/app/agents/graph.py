"""LangGraph workflow assembly with checkpointing + human-in-the-loop."""
from __future__ import annotations

from functools import lru_cache

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from app.agents.nodes import (
    fact_check_node,
    human_approval_node,
    planner_node,
    reflection_node,
    research_node,
    should_continue,
    writer_node,
)
from app.agents.state import ResearchState


@lru_cache(maxsize=1)
def build_graph():
    g = StateGraph(ResearchState)

    g.add_node("planner", planner_node)
    g.add_node("human_approval", human_approval_node)
    g.add_node("research", research_node)
    g.add_node("fact_check", fact_check_node)
    g.add_node("reflection", reflection_node)
    g.add_node("writer", writer_node)

    g.add_edge(START, "planner")
    g.add_edge("planner", "human_approval")
    g.add_edge("human_approval", "research")
    g.add_edge("research", "fact_check")
    g.add_edge("fact_check", "reflection")
    g.add_conditional_edges(
        "reflection",
        should_continue,
        {"planner": "planner", "writer": "writer"},
    )
    g.add_edge("writer", END)

    return g.compile(checkpointer=MemorySaver())
