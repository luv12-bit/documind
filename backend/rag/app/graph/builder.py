from langgraph.graph import END, START, StateGraph

from .nodes import (
    agent, detect_intent, expand_context, generate, refuse, retrieve, rerank,
    rewrite_query, route_after_expand, route_after_rerank,
)
from .state import RAGState


def build_graph():
    g = StateGraph(RAGState)
    g.add_node("detect_intent", detect_intent)
    g.add_node("rewrite_query", rewrite_query)
    g.add_node("retrieve", retrieve)
    g.add_node("rerank", rerank)
    g.add_node("expand_context", expand_context)
    g.add_node("generate", generate)
    g.add_node("agent", agent)
    g.add_node("refuse", refuse)

    g.add_edge(START, "detect_intent")
    g.add_edge("detect_intent", "rewrite_query")
    g.add_edge("rewrite_query", "retrieve")
    g.add_edge("retrieve", "rerank")
    g.add_conditional_edges(
        "rerank", route_after_rerank,
        {"expand_context": "expand_context", "agent": "agent", "refuse": "refuse"},
    )
    g.add_conditional_edges(
        "expand_context", route_after_expand, {"generate": "generate", "agent": "agent"}
    )
    g.add_edge("generate", END)
    g.add_edge("agent", END)
    g.add_edge("refuse", END)
    return g.compile()


rag_graph = build_graph()