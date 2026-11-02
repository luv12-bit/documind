import { Router } from "express";
import { query } from "../db/client.js";
import {authMiddleware} from '../middleware/auth.js';
import { workspaceMiddleware } from "../middleware/workspace.js";
import { executeTool } from "../tools/registry.js";

const toolsRouter = Router({ mergeParams: true });

toolsRouter.use(authMiddleware);
toolsRouter.use(workspaceMiddleware);

toolsRouter.post('/execute', async(req,res)=>{
    const {tool_name, arguments: args} = req.body;

    if(!tool_name){
        return res.status(400).json({error: 'tool_name is required'});
    }
    const result = await executeTool(tool_name, args ?? {}, req.workspaceId);
    const statusCode = result.status === 'success' ? 200 : result.status === 'rejected' ? 400 : 500;
    res.status(statusCode).json(result);
});

toolsRouter.get('/log', async(req,res) => {
    try {
        const result = await query(
            `SELECT id, tool_name, arguments, status, result, error_message, latency_ms, created_at
            FROM tool_calls
            WHERE workspace_id = $1
            ORDER BY created_at DESC
            LIMIT 50`,
            [req.workspaceId]
        );
        res.json({toolCalls: result.rows});
    } catch (error) {
        console.error('Failed to fetch tool call log:', error.message);
        res.status(500).json({error: 'Failed to fetch tool call log'});
    }
});

export default toolsRouter;