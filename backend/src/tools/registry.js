// src/tools/registry.js
import { z } from 'zod';
import { query } from '../db/client.js';
import { saveTask } from './executors/saveTask.js';
import { flagForReview } from './executors/flagForReview.js';
import { sendNotification } from './executors/sendNotification.js';

/**
 * Every tool the model is allowed to call. A tool NOT in this object
 * cannot be executed, no matter what the model outputs — this is the
 * whole safety mechanism from WORKING.md Section 4: the model's
 * output is just data (a name + JSON) until this registry decides
 * to act on it.
 */
export const TOOL_REGISTRY = {
  save_task: {
    schema: z.object({
      title: z.string().min(1, 'title is required').max(200),
      description: z.string().max(2000).optional(),
      due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'due_date must be YYYY-MM-DD').optional(),
      priority: z.enum(['low', 'medium', 'high']).default('medium'),
    }),
    execute: saveTask,
  },

  flag_for_review: {
    schema: z.object({
      target_type: z.enum(['document', 'answer']),
      target_id: z.string().uuid('target_id must be a valid UUID'),
      reason: z.string().min(1, 'reason is required').max(500),
    }),
    execute: flagForReview,
  },

  send_notification: {
    schema: z.object({
      message: z.string().min(1, 'message is required').max(1000),
    }),
    execute: sendNotification,
  },
};

/**
 * THE propose -> validate -> execute -> report cycle.
 *
 * workspaceId is passed in from the authenticated request context
 * (req.workspaceId, set by workspaceMiddleware) — NEVER read from
 * the model's own output. This is what stops a confused or
 * malicious tool call from writing into the wrong workspace, even
 * if it tried to include a workspace_id in its arguments.
 */
export async function executeTool(toolName, rawArgs, workspaceId) {
  const start = Date.now();
  const tool = TOOL_REGISTRY[toolName];

  // Step 1: is this even a registered tool?
  if (!tool) {
    const latency = Date.now() - start;
    await logToolCall(workspaceId, toolName, rawArgs, 'rejected', null, `Unknown tool: ${toolName}`, latency);
    return { status: 'rejected', error: `Unknown tool: ${toolName}` };
  }

  // Step 2: validate arguments against that tool's schema.
  const parsed = tool.schema.safeParse(rawArgs);
  if (!parsed.success) {
    const latency = Date.now() - start;
    const errorDetail = parsed.error.flatten();
    await logToolCall(workspaceId, toolName, rawArgs, 'rejected', null, JSON.stringify(errorDetail), latency);
    return { status: 'rejected', error: errorDetail };
  }

  // Step 3: execute the tool's real logic.
  try {
    const result = await tool.execute(workspaceId, parsed.data);
    const latency = Date.now() - start;
    await logToolCall(workspaceId, toolName, parsed.data, 'success', result, null, latency);
    return { status: 'success', result };
  } catch (err) {
    const latency = Date.now() - start;
    await logToolCall(workspaceId, toolName, parsed.data, 'failed', null, err.message, latency);
    return { status: 'failed', error: err.message };
  }
}

/**
 * Step 4/5: EVERY attempt gets logged — success, failure, or
 * rejection — regardless of outcome. This is what powers the
 * tool-call log / observability dashboard.
 */
async function logToolCall(workspaceId, toolName, args, status, result, errorMessage, latencyMs) {
  await query(
    `INSERT INTO tool_calls (workspace_id, tool_name, arguments, status, result, error_message, latency_ms)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      workspaceId,
      toolName,
      JSON.stringify(args ?? {}),
      status,
      result ? JSON.stringify(result) : null,
      errorMessage,
      latencyMs,
    ]
  );
}