import { query } from "../../db/client.js";

export async function flagForReview(workspaceId, {target_type, target_id, reason}){
    const result = await query(
        `INSERT INTO flags (workspace_id, target_type, target_id, reason)
        VALUES ($1, $2, $3, $4)
        RETURNING id, target_type, target_id, reason, created_at`,
        [workspaceId, target_type, target_id, reason]
    );
    return result.rows[0];
}