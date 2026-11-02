# Multi-Workspace Document Assistant — API Contracts

This document formalizes the 5 core contracts agreed upon for the Frontend mock service layer. Backend (Member 2), RAG Pipeline (Member 3), and Agentic Behavior (Member 4) can conform to these exact JSON schemas so frontend mock services (`src/services/`) can be cleanly swapped with real API calls.

---

## 1. Auth Contract (`/api/auth/login`, `/api/auth/signup`)

### Request
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

### Response
```json
{
  "user": {
    "id": "u1",
    "name": "Ayesha",
    "email": "user@example.com"
  },
  "token": "jwt-token-string"
}
```

---

## 2. Workspace Contract (`/api/workspaces`)

### Workspace Object
```json
{
  "id": "ws1",
  "name": "Marketing Docs",
  "role": "Owner",
  "members": [
    { "id": "u1", "name": "Ayesha", "role": "Owner" },
    { "id": "u2", "name": "Rahul", "role": "Editor" }
  ],
  "createdAt": "2026-08-01T10:00:00Z"
}
```

### Role Permissions
- **Owner**: Full access, create/delete workspace, manage members, upload & delete docs.
- **Editor**: Upload docs, chat, trigger tools.
- **Viewer**: Read-only, chat, view docs and tool logs.

---

## 3. Documents Contract (`/api/workspaces/:workspaceId/documents`)

### Document Object
```json
{
  "id": "d1",
  "name": "Q3_marketing_plan.pdf",
  "size": 2457600,
  "version": 2,
  "status": "done",
  "uploadedAt": "2026-09-18T10:30:00Z"
}
```

### Upload Lifecycle Stages (`status`)
1. `uploading`: File receiving in progress
2. `chunking`: Splitting into text chunks
3. `embedding`: Generating vector embeddings
4. `done`: Indexed and searchable in RAG
5. `failed`: Error during processing

---

## 4. Chat & Streaming Contract (`/api/workspaces/:workspaceId/chat`)

### Request
```json
{
  "message": "What is our budget for Q3 marketing?",
  "history": []
}
```

### Streaming Event Format (SSE / Chunk stream)
```json
{
  "id": "m1",
  "role": "assistant",
  "content": "Based on the Q3 Marketing Plan...",
  "streaming": true,
  "citations": [
    {
      "docId": "d1",
      "docName": "Q3_marketing_plan.pdf",
      "page": 4,
      "snippet": "Allocated budget for digital ads is $45,000."
    }
  ],
  "chunks": [
    {
      "chunkId": "c1",
      "docName": "Q3_marketing_plan.pdf",
      "page": 4,
      "text": "Budget summary for Q3 digital campaigns...",
      "similarityScore": 0.89
    }
  ]
}
```

---

## 5. Tool-Call Timeline / Observability Contract (`/api/workspaces/:workspaceId/tools`)

### Tool Log Entry
```json
{
  "id": "t1",
  "tool": "save_task",
  "args": {
    "title": "Follow up on Q3 budget review",
    "due_date": "2026-09-30"
  },
  "result": {
    "success": true,
    "taskId": "task1"
  },
  "status": "success",
  "latencyMs": 320,
  "timestamp": "2026-09-20T14:12:03Z"
}
```
