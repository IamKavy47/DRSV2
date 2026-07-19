"""MCP client — connects to the existing MCP research server.

This module never redefines web_search / wikipedia_search / arxiv_search /
web_scraper. Those tools already exist inside the MCP server and are
discovered dynamically via `client.get_tools()`.
"""
from __future__ import annotations

from functools import lru_cache
from typing import Any

from langchain_mcp_adapters.client import MultiServerMCPClient

from app.config import settings


@lru_cache(maxsize=1)
def _client() -> MultiServerMCPClient:
    return MultiServerMCPClient(
        {
            "research": {
                "url": settings.mcp_url,
                "transport": "streamable_http",
            }
        }
    )


async def get_mcp_tools() -> list[Any]:
    """Return the tools exposed by the connected MCP research server."""
    return await _client().get_tools()
