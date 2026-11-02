from typing import TypedDict


class RAGState(TypedDict, total=False):
    workspace_id: str
    user_id: str
    role: str
    question: str
    history: list[dict]
    wants_action: bool
    search_query: str
    retrieved: list[dict]
    chunks: list[dict]
    answer: str
    citations: list[dict]
    tool_calls: list[dict]
    grounded: bool