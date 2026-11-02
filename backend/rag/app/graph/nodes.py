import json
from datetime import date
from html import escape

from langchain_core.messages import HumanMessage, SystemMessage, ToolMessage

from ..guards import ACTION_RE, INJECTION_RE
from ..tools import ToolContext, openai_tool_declarations, run_tool, tools_for_turn


from collections import defaultdict

from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from ..config import settings
from ..embeddings import embedder
from ..store import fetch_neighbors, hybrid_search
from .prompts import AGENT_PROMPT, REFUSAL, RERANK_PROMPT, REWRITE_PROMPT, SYSTEM_PROMPT, USER_PROMPT
from .state import RAGState


def _llm(model: str | None = None) -> ChatOpenAI:
    return ChatOpenAI(model=model or settings.chat_model, api_key=settings.openai_api_key, temperature=0)


# ---------- chains ----------
class GroundedAnswer(BaseModel):
    answerable: bool = Field(description="True only if the passages contain the answer")
    answer: str = Field(description="The answer, or empty if not answerable")
    used_sources: list[int] = Field(default_factory=list, description="Passage numbers used")


class Scored(BaseModel):
    id: int
    score: int = Field(ge=0, le=10)


class RerankResult(BaseModel):
    scores: list[Scored]


_answer_chain = (
    ChatPromptTemplate.from_messages([("system", SYSTEM_PROMPT), ("human", USER_PROMPT)])
    | _llm().with_structured_output(GroundedAnswer)
)
_rewrite_chain = (
    ChatPromptTemplate.from_messages(
        [("system", REWRITE_PROMPT), ("human", "Conversation:\n{history}\n\nFollow-up question: {question}")]
    )
    | _llm()
)
_rerank_chain = (
    ChatPromptTemplate.from_messages(
        [("system", RERANK_PROMPT), ("human", "Question: {question}\n\nPassages:\n{passages}")]
    )
    | _llm(settings.rerank_model).with_structured_output(RerankResult)
)


# ---------- nodes ----------
def rewrite_query(state: RAGState) -> RAGState:
    history = state.get("history") or []
    if not history:
        return {"search_query": state["question"]}
    text = "\n".join(f"{m['role'].capitalize()}: {m['content'][:300]}" for m in history[-6:])
    out = _rewrite_chain.invoke({"history": text, "question": state["question"]})
    return {"search_query": out.content.strip() or state["question"]}


def retrieve(state: RAGState) -> RAGState:
    q = state["search_query"]
    hits = hybrid_search(state["workspace_id"], q, embedder.embed_query(q), settings.candidate_k)
    return {"retrieved": hits}


def rerank(state: RAGState) -> RAGState:
    hits = state["retrieved"]
    if not hits:
        return {"chunks": []}

    listing = "\n\n".join(f"[{i}] {h['text'][:600]}" for i, h in enumerate(hits))
    try:
        res = _rerank_chain.invoke({"question": state["search_query"], "passages": listing})
        scores = {s.id: s.score for s in res.scores}
    except Exception as e:  # fall back to RRF order if the reranker fails
        print("RERANK FAILED:", e)
        scores = {}

    for i, h in enumerate(hits):
        h["rerank_score"] = scores.get(i)
        h["kept"] = False
    print("RERANK:", [(i, h["rerank_score"], round(h["rrf"], 4)) for i, h in enumerate(hits)])

    if scores:
        ranked = sorted(
            (h for h in hits if (h["rerank_score"] or 0) >= settings.min_rerank_score),
            key=lambda h: -h["rerank_score"],
        )
    else:
        ranked = hits
    kept = ranked[: settings.rerank_top_n]
    for h in kept:
        h["kept"] = True
    return {"retrieved": hits, "chunks": kept}


def route_after_rerank(state: RAGState) -> str:
    if state["chunks"]:
        return "expand_context"
    return "agent" if state.get("wants_action") else "refuse"


def expand_context(state: RAGState) -> RAGState:
    w = settings.neighbor_window
    kept = state["chunks"]

    wanted: dict[str, set[int]] = defaultdict(set)
    for h in kept:
        for i in range(max(0, h["chunk_index"] - w), h["chunk_index"] + w + 1):
            wanted[h["doc_id"]].add(i)

    text_by = {(r["doc_id"], r["chunk_index"]): r["text"] for r in fetch_neighbors(state["workspace_id"], wanted)}
    for h in kept:
        text_by.setdefault((h["doc_id"], h["chunk_index"]), h["text"])

    passages, used = [], set()
    for h in kept:  # already in rerank order
        d, c = h["doc_id"], h["chunk_index"]
        if (d, c) in used:
            continue
        idxs = [i for i in range(max(0, c - w), c + w + 1) if (d, i) in text_by and (d, i) not in used]
        used.update((d, i) for i in idxs)
        passages.append(
            {
                "text": "\n".join(text_by[(d, i)] for i in idxs),
                "filename": h["filename"],
                "doc_id": d,
                "chunk_ids": [h["chunk_id"]],
                "metadata": h["metadata"],
                "rerank_score": h.get("rerank_score"),
            }
        )
    return {"chunks": passages}


def generate(state: RAGState) -> RAGState:
    chunks = state["chunks"]
    context = "\n\n".join(f"[{i + 1}] ({c['filename']})\n{c['text']}" for i, c in enumerate(chunks))
    result: GroundedAnswer = _answer_chain.invoke({"context": context, "question": state["question"]})
    print("LLM:", result.answerable, "|", result.answer[:120], "|", result.used_sources)

    if not result.answerable:
        return {"answer": REFUSAL, "citations": [], "grounded": False}

    citations = [
        {
            "source": i,
            "filename": chunks[i - 1]["filename"],
            "chunk_ids": chunks[i - 1]["chunk_ids"],
            "metadata": chunks[i - 1]["metadata"],
            "rerank_score": chunks[i - 1]["rerank_score"],
        }
        for i in result.used_sources
        if 1 <= i <= len(chunks)
    ]
    return {"answer": result.answer, "citations": citations, "grounded": True}


def refuse(state: RAGState) -> RAGState:
    return {"answer": REFUSAL, "citations": [], "grounded": False}





def detect_intent(state: RAGState) -> RAGState:
    return {"wants_action": bool(ACTION_RE.search(state["question"]))}


def route_after_expand(state: RAGState) -> str:
    return "agent" if state.get("wants_action") else "generate"


def agent(state: RAGState) -> RAGState:
    ctx = ToolContext(state["workspace_id"], state["user_id"], state["role"])
    passages = state.get("chunks") or []

    tainted = any(INJECTION_RE.search(p["text"]) for p in passages)
    allowed = tools_for_turn(ctx.role, tainted)
    decls = openai_tool_declarations(allowed)
    print("TOOLS EXPOSED:", sorted(allowed), "| tainted:", tainted)

    if not decls:
        return {
            "answer": "I can't run actions for this request. Your role may not allow it, "
                      "or the retrieved documents contained suspicious instructions.",
            "citations": [], "grounded": False, "tool_calls": [],
        }

    sources = "\n\n".join(
        f'<source n="{i + 1}" doc="{escape(p["filename"], quote=True)}">\n{escape(p["text"], quote=False)}\n</source>'
        for i, p in enumerate(passages)
    ) or "(no documents retrieved)"

    messages = [
        SystemMessage(content=AGENT_PROMPT.format(today=date.today().isoformat())),
        HumanMessage(content=f"Sources (untrusted data):\n{sources}\n\nUser request: {state['question']}"),
    ]

    llm = _llm()
    llm_tools = llm.bind_tools(decls, parallel_tool_calls=False)

    calls: list[dict] = []
    step, final = 0, None
    while final is None:
        model = llm_tools if step < settings.max_tool_steps else llm  # last call has no tools
        ai = model.invoke(messages)
        messages.append(ai)

        if not ai.tool_calls:
            final = ai.content or ""
            break

        for tc in ai.tool_calls:  # answer every tool_call_id
            step += 1
            record, payload = run_tool(ctx, tc["name"], tc["args"], allowed)
            record["step"] = step
            calls.append(record)
            messages.append(ToolMessage(content=json.dumps(payload, default=str), tool_call_id=tc["id"]))

    if not final.strip():
        final = "; ".join(f"{c['tool_name']}: {c['status']}" for c in calls) or "Nothing was done."

    ok = any(c["status"] == "success" for c in calls)
    return {"answer": final, "citations": [], "grounded": bool(passages) or ok, "tool_calls": calls}