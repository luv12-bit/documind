from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Reads the backend's root .env (shared DATABASE_URL / SUPABASE_*), then rag/.env as an override.
_RAG_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_RAG_DIR.parent / ".env", _RAG_DIR / ".env"),
        extra="ignore",  # the shared .env also holds Node-only keys (PORT, GEMINI_API_KEY, ...)
    )

    openai_api_key: str
    database_url: str
    supabase_url: str
    supabase_anon_key: str
    internal_api_key: str = ""  # shared secret with the Node backend; /internal/* is disabled if empty
    chat_model: str = "gpt-4o-mini"
    embedding_model: str = "text-embedding-3-small"
    embedding_dim: int = 768  # must match chunks.embedding vector(768)
    top_k: int = 5
    max_distance: float = 0.65  # cosine distance ceiling (lower = more similar)
    candidate_k: int = 20
    rerank_model: str = "gpt-4o-mini"
    rerank_top_n: int = 5
    min_rerank_score: int = 4   # 0-10, chunks below this are dropped
    neighbor_window: int = 1    # chunks on each side of a hit
    rrf_k: int = 60
    
    max_tool_steps: int = 4


settings = Settings()