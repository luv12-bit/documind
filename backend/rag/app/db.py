from psycopg_pool import ConnectionPool
from pgvector.psycopg import register_vector

from .config import settings


def _configure(conn):
    register_vector(conn)


# prepare_threshold=None keeps this safe behind Supabase's transaction pooler (port 6543)
pool = ConnectionPool(
    settings.database_url,
    configure=_configure,
    kwargs={"prepare_threshold": None},
    open=True,
)