import { query } from "../../db/client.js";

export async function sendNotification(worskpaceId,{message}){
    const result = await query(`SELECT webhook_url FROM workspaces WHERE id = $1`, [worskpaceId]);
    const webhookUrl = result.rows[0]?.webhook_url;

    if(!webhookUrl){
        throw new Error(
            'No notification webhook configures for this workspace. Set on via PATCH /api/workspaces/:workspaceId/webhook first.'
        );
    }

    const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({ text: message }),
    });

    if(!response.ok){
        throw new Error(`Webhook request failed with status ${response.status}`);
    }
    return { delivered: true, webhookStatus: response.status};
}
