// src/index.js
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { query } from './db/client.js';
import workspacesRouter from './routes/workspaces.js';
import documentsRouter from './routes/document.js';
import chatRouter from './routes/chat.js';
import toolsRouter from './routes/tools.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/health/db', async (_req, res) => {
  try {
    const result = await query('SELECT NOW() AS current_time');
    res.json({ status: 'ok', db_time: result.rows[0].current_time });
  } catch (err) {
    console.error('DB health check failed:', err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/workspaces', workspacesRouter);
app.use('/api/workspaces/:workspaceId/documents', documentsRouter);
app.use('/api/workspaces/:workspaceId/chat', chatRouter);
app.use('/api/workspaces/:workspaceId/tools', toolsRouter);

app.listen(env.PORT, () => console.log(`Backend running on :${env.PORT}`));