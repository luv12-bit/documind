CREATE EXTENSION IF NOT EXISTS vector;

--- 1. Workspaces--
CREATE TABLE workspaces(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    owner_id uuid NOT NULL, --references auth.users(id) from Supabase Auth
    webhook_url text, -- Slack/Discord incoming webhook for the send_notification tool
    created_at timestamptz NOT NULL DEFAULT now()
);

--- 2. workspace_members --- 
-- this table answers whether this user belong to this workspace and with what role; this is checked by middleware before any workspace scoped query runs.
CREATE TABLE workspace_members(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    role text NOT NULL CHECK(role IN('owner','editor','viewer')),
    invited_at timestamptz NOT NULL DEFAULT NOW(),
    UNIQUE(workspace_id,user_id) -- a user cannot be added twice to the same workspace
);

CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);

-- 3. documents
CREATE TABLE documents(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, -- isolation tag
    filename text NOT NULL,
    content_hash text NOT NULL, -- for the idempotency check on reupload
    status text NOT NULL DEFAULT 'processing',
    version int NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(),

    -- same file re uploaded into the same workspace is a duplicate
    -- the same file in a DIFFERENT WORKSPACE is separate data
    UNIQUE(workspace_id, content_hash)
);

CREATE INDEX idx_documents_workspace ON documents(workspace_id);

-- 4. chunks -> the core isolation critical table
-- single shared table for ALL workspaces' vectors (as per the brief). workspace_id is what keeps them apart and every query against this table MUST include WHERE workspace_id = :active as part of the query itself
CREATE TABLE chunks(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    doc_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_text text NOT NULL,
    embedding vector(768), -- dimension must match our embedding models output
    chunk_index int NOT NULL,
    metadata jsonb DEFAULT '{}', -- page number, section, etc.
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Composite index: workspace_id first, so Postgres can narrow down
-- to one workspace's rows before doing any vector math at all.
CREATE INDEX idx_chunks_workspace ON chunks(workspace_id);
CREATE INDEX idx_chunks_doc ON chunks(doc_id);

-- Vector similarity index (IVFFlat) — speeds up the <-> ORDER BY
-- once you have enough rows (hundreds+) to make it worth it.
-- Safe to create now even with an empty table.
CREATE INDEX idx_chunks_embedding ON chunks
USING ivfflat (embedding vector_cosine_ops)
WITH (lists=100);

-- 5. tasks
CREATE TABLE tasks(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text,
    due_date date,
    priority text NOT NULL DEFAULT 'medium' CHECK (priority IN('low','medium','high')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_workspace ON tasks(workspace_id);

-- 6. tool_calls
CREATE TABLE tool_calls(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    tool_name text NOT NULL,
    arguments jsonb NOT NULL,
    status text NOT NULL CHECK(status IN('success','failed','rejected')),
    result jsonb,
    error_message text,
    latency_ms int,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tool_calls_workspace ON tool_calls(workspace_id);
CREATE INDEX idx_tool_calls_created ON tool_calls(created_at DESC);

-- 7. flags(writes from the flag_for_review tool)
CREATE TABLE flags(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    target_type text NOT NULL CHECK(target_type IN('document','answer')),
    target_id uuid NOT NULL,
    reason text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_flags_workspace ON flags(workspace_id);

SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' ORDER BY table_name;