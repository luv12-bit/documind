// src/routes/chat.js
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/client.js';
import { authMiddleware } from '../middleware/auth.js';
import { workspaceMiddleware } from '../middleware/workspace.js';
import { askRag, RagError } from '../services/ragClient.js';

const chatRouter = Router({ mergeParams: true });

chatRouter.use(authMiddleware);
chatRouter.use(workspaceMiddleware);

const chatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(2000),
});

chatRouter.post('/', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  try {
    // The RAG service retrieves, answers, runs any requested tools, and
    // writes both the user and assistant rows to chat_messages.
    const out = await askRag({
      workspaceId: req.workspaceId,
      userId: req.user.id,
      question: parsed.data.message,
    });

    res.json({
      answer: out.answer,
      grounded: out.grounded,
      citations: out.citations,
      toolCalls: out.tool_calls,
      searchQuery: out.search_query,
    });
  } catch (err) {
    console.error('Chat request failed:', err.message);
    const status = err instanceof RagError && err.status === 503 ? 503 : 500;
    res.status(status).json({ error: 'Failed to process chat message' });
  }
});

chatRouter.get('/history', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, role, content, retrieved_chunks, created_at
       FROM chat_messages
       WHERE workspace_id = $1 AND user_id = $2
       ORDER BY created_at ASC`,
      [req.workspaceId, req.user.id]
    );
    res.json({ messages: result.rows });
  } catch (err) {
    console.error('Failed to fetch chat history:', err.message);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

export default chatRouter;
