from langchain_openai import OpenAIEmbeddings

from .config import settings

embedder = OpenAIEmbeddings(
    model=settings.embedding_model,
    dimensions=settings.embedding_dim,
    api_key=settings.openai_api_key,
)