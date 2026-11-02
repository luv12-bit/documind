import {query} from "../../db/client.js";

/**
 * Executes the save_task tool. Receives ALREADY-VALIDATED args
 * (registry.js runs the zod schema before this ever gets called).
 * workspaceId comes from the authenticated session, never from args.
 */

export async function saveTask(workspaceId, { title, description, due_date, priority}){
    const result = await query(
        `INSERT INTO tasks (workspace_id, title, description, due_date, priority)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, title, description, due_date, priority, created_at`,
        [workspaceId, title, description ?? null, due_date ?? null, priority]
    );
    return result.rows[0];
}