# DocuMind

A multi-workspace document assistant. Upload PDF or TXT files to a workspace, then chat with them and get answers with citations. The assistant can also run actions (save a task, send a notification, flag for review), which are logged.

| Folder | What it is | Port |
|---|---|---|
| `frontend/` | React + Vite + Tailwind web app | 5173 |
| `backend/` | Node + Express API (auth check, workspaces, documents, chat, tool log) | 4000 |
| `backend/rag/` | Python + FastAPI + LangGraph RAG service (parsing, embeddings, retrieval, answers) | 8000 |

Login and signup go straight to Supabase from the frontend. The Node API verifies the Supabase token and forwards chat and upload requests to the RAG service.

## Requirements

- Node.js 18 or newer
- Python 3.13 (or close) with pip
- A Supabase project with the `vector` extension and email/password auth
- An OpenAI API key

## First-time setup

1. **Database.** In the Supabase SQL editor run, in order:
   1. `backend/src/db/schema.sql`
   2. `backend/src/db/migrations/001_add_chat_messages.sql`
   3. `backend/src/db/migrations/002_chat_content_and_webhook.sql`
2. **Environment files.** Copy the examples and fill in your own values (ask the team for the shared Supabase and OpenAI details, never commit them):
   - `backend/.env.example` to `backend/.env`
   - `frontend/.env.example` to `frontend/.env`
3. **Install dependencies.**
   ```bash
   cd backend && npm install && npm run rag:install
   cd ../frontend && npm install
   ```
   Tip: use a Python virtual environment for the RAG service to avoid package clashes.

## Run

Three terminals:

```bash
cd backend && npm run rag     # RAG service  -> http://localhost:8000
cd backend && npm run dev     # Node API     -> http://localhost:4000
cd frontend && npm run dev    # Web app      -> http://localhost:5173
```

Health check: `http://localhost:4000/health`.

## Team workflow (Git)

One-time, on each machine:

```bash
git clone https://github.com/<owner>/<repo>.git
cd <repo>
git config pull.rebase true        # keep history linear when pulling
git config rebase.autoStash true   # stash and restore local edits automatically
```

Rules we follow:

- **Never push straight to `main`.** Work on a branch and open a Pull Request.
- **Branch names:** `feature/<short-name>`, `fix/<short-name>`.
- **Small, frequent commits** with clear messages, for example `Add rename workspace endpoint`.
- **Never commit secrets** (`.env`, API keys, service-role keys). `.gitignore` covers this, but check `git status` before committing.

Daily loop:

```bash
git checkout main
git pull                              # get the latest main
git checkout -b feature/my-change     # start a branch from it

# ...edit files...
git add <files>
git commit -m "Describe the change"

git fetch origin
git rebase origin/main                # replay your commits on top of the newest main
# fix any conflicts, then: git add <file> && git rebase --continue

git push -u origin feature/my-change  # first push of the branch
# after rebasing a branch that is already pushed:
git push --force-with-lease
```

Then open a Pull Request on GitHub, get one teammate to review, and merge with **Squash and merge** (or **Rebase and merge**).

If a rebase goes wrong, `git rebase --abort` puts everything back as it was.

## Who works where (suggested)

To keep conflicts rare, agree on areas, for example: frontend UI, Node API and database, RAG pipeline, tools and agent behaviour. If two people must touch the same file, tell each other first and merge small changes often.

## API summary

All routes except `/health` need `Authorization: Bearer <supabase access token>`.

| Method | Route | Role |
|---|---|---|
| GET / POST | `/api/workspaces` | member / any user |
| PATCH / DELETE | `/api/workspaces/:id` | owner |
| GET | `/api/workspaces/:id/documents` | viewer+ |
| POST | `/api/workspaces/:id/documents/upload` | editor+ |
| DELETE | `/api/workspaces/:id/documents/:docId` | owner |
| POST | `/api/workspaces/:id/chat` | viewer+ |
| GET | `/api/workspaces/:id/chat/history` | viewer+ |
| GET | `/api/workspaces/:id/tools/log` | viewer+ |
