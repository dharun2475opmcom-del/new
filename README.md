# AI-Powered IT Helpdesk Assistant

A local full-stack internship MVP for IT ticket management with MongoDB persistence, Redis caching, Ollama-powered RAG, and Supertest API tests.

## Stack
- Frontend: React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide
- Backend: Node.js, Express, JavaScript, Mongoose
- Persistence: MongoDB
- Cache: Redis (graceful fallback if unavailable)
- AI: Google Gemini API (`gemini-2.5-flash` + `gemini-embedding-001`) when `GEMINI_API_KEY` is set; otherwise Ollama (`qwen2.5:3b` + `nomic-embed-text`)
- RAG: PDF/TXT ingestion, chunking, embeddings stored in MongoDB, cosine similarity retrieval
- Tests: Jest + Supertest

## Prerequisites
- Node.js 20+
- MongoDB running locally (default `mongodb://127.0.0.1:27017/it_helpdesk`)
- Redis running locally (default `redis://127.0.0.1:6379`)
- For cloud AI, create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey) and set `GEMINI_API_KEY` in `backend/.env`. The key stays on the backend and must not be committed.
- Or install Ollama for local AI:
  ```powershell
  ollama pull qwen2.5:3b
  ollama pull nomic-embed-text
  ollama serve
  ```

When `GEMINI_API_KEY` is present, Gemini is used for chat and embeddings; otherwise the backend uses Ollama. Gemini API access and free-tier availability depend on your Google account and region. Gemini mode sends user prompts and retrieved knowledge-base excerpts to Google; do not use sensitive data unless your organization permits it. Redis is optional at runtime: the API falls back to MongoDB if Redis is unavailable. MongoDB is required for persistent application data. At least one configured AI provider is required for live AI/RAG answers.

## Quick start (Windows PowerShell)
1. Start MongoDB and Redis in separate terminals/services. Configure either `GEMINI_API_KEY` or Ollama for AI.
2. Copy `backend/.env.example` to `backend/.env`.
3. In terminal 1:
   ```powershell
   cd "$HOME\Documents\intern project\backend"
   npm install
   npm run dev
   ```
4. In terminal 2:
   ```powershell
   cd "$HOME\Documents\intern project\frontend"
   npm install
   npm run dev
   ```
5. Open the Vite URL shown in the terminal (usually http://localhost:5173).
6. Create an account at `/signup`. You will be signed in automatically; existing users can sign in at `/login`.

The dashboard and application API require an authenticated account. Sessions are stored securely and can be ended with **Sign out** in the sidebar.

## API
- `GET /api/health`
- `GET /api/tickets`, `POST /api/tickets`, `GET /api/tickets/:id`
- `PUT /api/tickets/:id`, `PATCH /api/tickets/:id/status`, `DELETE /api/tickets/:id`
- `GET /api/dashboard/stats`, `GET /api/dashboard/activity`
- `GET /api/technicians`, `POST /api/technicians`, `PUT /api/technicians/:id`
- `GET /api/knowledge`, `POST /api/knowledge/upload`, `DELETE /api/knowledge/:id`, `POST /api/knowledge/search`
- `POST /api/ai/chat`, `POST /api/ai/suggest-resolution`, `POST /api/ai/categorize-ticket`
- `GET /api/history`

## Tests
```powershell
cd backend
npm install
npm test
```
Tests use an isolated in-memory MongoDB and mock external Redis/Ollama dependencies where appropriate. The test suite uses Supertest against the Express app without opening a network listener.

## RAG notes
Upload PDF or TXT files in Knowledge Base. The backend extracts text, chunks it, requests embeddings from the selected AI provider, and stores vectors in MongoDB. Queries are embedded and compared using cosine similarity. The response is grounded in retrieved chunks and returns source filenames. If you change AI providers or embedding models, re-upload documents so their embeddings match. If there are no relevant chunks, the assistant says the knowledge base does not contain enough information.

## Project structure
- `frontend/` React dashboard
- `backend/` Express API, Mongo models, Redis, Ollama and RAG services
- `documentation/` sample IT troubleshooting guides
