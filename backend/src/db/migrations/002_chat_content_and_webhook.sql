-- chat_messages.content is written by the RAG service and the chat history route,
-- but 001 never created it. workspaces.webhook_url is used by send_notification.
-- Idempotent: safe to run on a database that already has either column.
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS content text NOT NULL DEFAULT '';
ALTER TABLE chat_messages ALTER COLUMN content DROP DEFAULT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS webhook_url text;
