// src/routes/document.js
import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { query } from '../db/client.js';
import { authMiddleware } from '../middleware/auth.js';
import { workspaceMiddleware, requireRole } from '../middleware/workspace.js';
import { ingestDocument, RagError } from '../services/ragClient.js';

const documentsRouter = Router({ mergeParams: true });

/**
 * Determines the "effective" file type from the extension plus the
 * client-reported mimetype. Mimetype alone is client-supplied and
 * sometimes generic (application/octet-stream), so extension counts too.
 */
function detectFileType(filename, mimetype) {
  const ext = path.extname(filename).toLowerCase();

  if (ext === '.pdf' || mimetype === 'application/pdf') return 'pdf';
  if (ext === '.txt' || mimetype === 'text/plain') return 'txt';

  return null; // unsupported
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const type = detectFileType(file.originalname, file.mimetype);
    if (!type) {
      return cb(
        new Error(
          `Unsupported file type: "${file.originalname}" (${file.mimetype}). Only .txt and .pdf are supported.`
        )
      );
    }
    cb(null, true);
  },
});

documentsRouter.use(authMiddleware);
documentsRouter.use(workspaceMiddleware);

documentsRouter.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, filename, status, version, created_at
       FROM documents WHERE workspace_id = $1 ORDER BY created_at DESC`,
      [req.workspaceId]
    );
    res.json({ documents: result.rows });
  } catch (err) {
    console.error('Failed to list documents:', err.message);
    res.status(500).json({ error: 'Failed to list documents' });
  }
});

documentsRouter.delete('/:docId', requireRole('owner'), async (req, res) => {
  const { docId } = req.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(docId)) {
    return res.status(400).json({ error: 'Invalid document id' });
  }
  try {
    // chunks reference documents ON DELETE CASCADE, so they are removed too.
    const result = await query(`DELETE FROM documents WHERE id = $1 AND workspace_id = $2`, [
      docId,
      req.workspaceId,
    ]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Document not found' });
    res.json({ message: 'Document deleted' });
  } catch (err) {
    console.error('Failed to delete document:', err.message);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

documentsRouter.post(
  '/upload',
  requireRole('owner', 'editor'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        // Covers our fileFilter rejection and multer's own errors (e.g. LIMIT_FILE_SIZE).
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided (expected field name "file")' });
    }

    try {
      // RAG service: dedupe by content hash, parse, chunk, embed, store, set status.
      const out = await ingestDocument({
        workspaceId: req.workspaceId,
        userId: req.user.id,
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
      });

      if (out.status === 'duplicate') {
        return res.status(200).json({
          message: 'Document already exists in this workspace — skipped re-ingestion',
          document: { id: out.doc_id },
        });
      }
      if (out.status === 'failed') {
        return res.status(422).json({
          error: out.error || 'Failed to process document',
          document: { id: out.doc_id, status: 'failed' },
        });
      }
      res.status(201).json({
        document: { id: out.doc_id, filename: req.file.originalname, status: out.status },
        chunksCreated: out.chunks,
      });
    } catch (err) {
      console.error('Document upload failed:', err.message);
      const status = err instanceof RagError && err.status === 503 ? 503 : 500;
      res.status(status).json({ error: 'Failed to process document' });
    }
  }
);

export default documentsRouter;
