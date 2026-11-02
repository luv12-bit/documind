import {query} from '../db/client.js';

export async function workspaceMiddleware(req,res,next){
    const {workspaceId} = req.params;

    if(!workspaceId){
        return res.status(400).json({ error: 'workspaceId is required in the route '});
    }

    try {
        const result = await query(
            `SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
            [workspaceId,req.user.id]
        );

        if(result.rows.length === 0){
            // Deliberately the same error whether the workspace doesn't
            // exist or the user just isn't a member of it — don't leak
            // which workspaces exist to users who aren't in them.
            return res.status(403).json({ error: 'You do not have access to this workspace' });
        }

        req.workspaceId = workspaceId;
        req.workspaceRole = result.rows[0].role;
        next();
    } catch (error) {
        console.error('Workspace membership check failed:', error.message);
        res.status(500).json({ error: 'Failed to verify workspace access' });
    }
}

/**
 * Optional stricter check for routes that should only be usable
 * by owners/editors, not viewers (e.g. uploading a document,
 * inviting a member). Use AFTER workspaceMiddleware.
 */

export function requireRole(...allowedRoles){
    return (req,res,next) => {
        if(!allowedRoles.includes(req.workspaceRole)){
            return res.status(403).json({ error: `Requires role: ${allowedRoles.join(' or ')}`});
        }
        next();
    };
}