// src/routes/workspaces.js
import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/client.js';
import { authMiddleware } from '../middleware/auth.js';
import { workspaceMiddleware, requireRole } from '../middleware/workspace.js';

const router = Router();

// Every route in this file requires a verified user first.
router.use(authMiddleware);

const createWorkspaceSchema = z.object({
  name: z.string().min(1, 'Workspace name is required').max(100),
});

/**
 * POST /api/workspaces
 * Creates a new workspace, owned by the requesting user, and
 * immediately adds them as a member with role = 'owner'.
 */
router.post('/', async (req, res) => {
  const parsed = createWorkspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { name } = parsed.data;
  const ownerId = req.user.id;

  // IMPORTANT: a transaction (BEGIN/COMMIT/ROLLBACK) must run on ONE
  // dedicated connection, checked out with pool.connect(). Using the
  // shared query() helper (which calls pool.query()) for each
  // statement lets different statements land on different pooled
  // connections — BEGIN on one, the INSERTs on another — so nothing
  // is actually wrapped in a real transaction, and a connection can
  // get stuck "mid-transaction" forever, blocking later queries with
  // an unreleasable lock. This bit us directly: it's why document
  // uploads were hanging.
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const workspaceResult = await client.query(
      `INSERT INTO workspaces (name, owner_id) VALUES ($1, $2) RETURNING id, name, owner_id, created_at`,
      [name, ownerId]
    );
    const workspace = workspaceResult.rows[0];

    await client.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2, 'owner')`,
      [workspace.id, ownerId]
    );

    await client.query('COMMIT');

    res.status(201).json({ workspace });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Failed to create workspace:', err.message);
    res.status(500).json({ error: 'Failed to create workspace' });
  } finally {
    client.release(); // always return the connection to the pool, success or failure
  }
});

/**
 * GET /api/workspaces
 * Lists all workspaces the requesting user is a member of,
 * along with their role in each.
 */
router.get('/', async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await query(
      `SELECT w.id, w.name, w.owner_id, w.created_at, wm.role
       FROM workspaces w
       JOIN workspace_members wm ON wm.workspace_id = w.id
       WHERE wm.user_id = $1
       ORDER BY w.created_at DESC`,
      [userId]
    );

    res.json({ workspaces: result.rows });
  } catch (err) {
    console.error('Failed to list workspaces:', err.message);
    res.status(500).json({ error: 'Failed to list workspaces' });
  }
});

/**
 * GET /api/workspaces/:workspaceId
 * Returns a single workspace's details — but ONLY if the requesting
 * user is actually a member. This is our first route protected by
 * workspaceMiddleware, so it's a good one to test the 403 behavior with.
 */
router.get('/:workspaceId', workspaceMiddleware, async (req, res) => {
  const result = await query(`SELECT id, name, owner_id, created_at FROM workspaces WHERE id = $1`, [
    req.workspaceId,
  ]);

  res.json({ workspace: result.rows[0], your_role: req.workspaceRole });
});

/**
 * PATCH /api/workspaces/:workspaceId
 * Renames a workspace. Owner-only.
 */
router.patch('/:workspaceId', workspaceMiddleware, requireRole('owner'), async (req, res) => {
  const parsed = createWorkspaceSchema.safeParse({ name: req.body?.name?.trim?.() });
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  try {
    const result = await query(
      `UPDATE workspaces SET name = $1 WHERE id = $2 RETURNING id, name, owner_id, created_at`,
      [parsed.data.name, req.workspaceId]
    );
    res.json({ workspace: result.rows[0] });
  } catch (err) {
    console.error('Failed to rename workspace:', err.message);
    res.status(500).json({ error: 'Failed to rename workspace' });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId
 * Permanently deletes a workspace. Owner-only. Members, documents, chunks,
 * chat messages, tasks, tool calls and flags are removed by ON DELETE CASCADE.
 */
router.delete('/:workspaceId', workspaceMiddleware, requireRole('owner'), async (req, res) => {
  try {
    await query(`DELETE FROM workspaces WHERE id = $1`, [req.workspaceId]);
    res.json({ message: 'Workspace deleted' });
  } catch (err) {
    console.error('Failed to delete workspace:', err.message);
    res.status(500).json({ error: 'Failed to delete workspace' });
  }
});

const setWebhookSchema = z.object({
  webhook_url: z.string().url('webhook_url must be a valid URL'),
});

/**
 * PATCH /api/workspaces/:workspaceId/webhook
 * Sets the Slack/Discord incoming-webhook URL used by the
 * send_notification tool. Owner-only — this is a sensitive setting,
 * not something editors/viewers should be able to change.
 */
router.patch('/:workspaceId/webhook', workspaceMiddleware, requireRole('owner'), async (req, res) => {
  const parsed = setWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  try {
    await query(`UPDATE workspaces SET webhook_url = $1 WHERE id = $2`, [
      parsed.data.webhook_url,
      req.workspaceId,
    ]);
    res.json({ message: 'Webhook URL updated' });
  } catch (err) {
    console.error('Failed to set webhook:', err.message);
    res.status(500).json({ error: 'Failed to set webhook' });
  }
});

export default router;