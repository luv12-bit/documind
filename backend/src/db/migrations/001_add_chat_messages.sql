CREATE TABLE chat_messages(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id uuid NOT NULL, -- who asked the question
    role text NOT NULL,
    retrieved_chunks jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chat_messages ON chat_messages(workspace_id);
CREATE INDEX idx_chat_messages_created ON chat_messages(created_at DESC);