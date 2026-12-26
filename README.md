# TrustMesh AI

AI-powered dataset, model, and inference integrity assurance platform. It includes a React/Vite frontend, Java Spring Boot API, and Python FastAPI AI agent.

## Project Structure

```text
trustmesh-ai/
├── agent-service/ # Python FastAPI + Google Gen AI SDK Copilot & Guardrail (.env)
├── backend/       # Java 21 + Spring Boot 4.2.0 REST API, JWT Auth & RBAC (port 8080)
├── frontend/      # React + Vite + Tailwind CSS editorial UI (port 5173)
├── database/      # Persistent H2 (PostgreSQL mode) storage & schema.sql
├── test-samples/  # Real PNG image batches & .onnx binaries for manual UI testing
├── node_modules/  # Kept outside frontend/ and ignored by .gitignore
└── .gitignore     # Ignores .env, .venv, node_modules, target, dist, *.db
```

## Configure Gemini API Key

Edit `agent-service/.env` and paste your Google Gemini API key:

```env
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.1-flash-lite
TRUSTMESH_BACKEND_URL=http://127.0.0.1:8080
```

*(Never commit `.env` — it is ignored by `.gitignore`. If `GEMINI_API_KEY` is blank, the helper runs in deterministic fallback mode while still checking live Spring Boot telemetry.)*

## Run in VS Code (3 Terminals — Short Commands)

Open 3 terminals at the project root:

```bash
# Terminal 1 — Python AI Helper (http://127.0.0.1:8000)
npm run agent

# Terminal 2 — Spring Boot Backend (http://localhost:8080)
npm run backend

# Terminal 3 — React Frontend (http://localhost:5173)
npm start
```

*(You can also run `cd frontend && npm start` or `npm test` at root to run Python pytest, Maven tests, Vite build, and oxlint together.)*

## Verification Tests & Build

```bash
# Python FastAPI agent & guardrail tests
cd agent-service && .venv/bin/pytest -v

# Backend unit, security & multi-tenant tests
cd backend && ./mvnw test

# Frontend production build & lint
cd frontend && npm run build && npm run lint
```

## Local development

# TRUSTMESH AI

AI-powered data, model, and inference integrity assurance platform.

The repository contains the React/Vite frontend, Java Spring Boot backend, and Python FastAPI AI agent.

## Local development

- Frontend: `cd frontend && npm install && npm start` (http://localhost:5173)
- Backend: `npm run backend` from the repository root (http://localhost:8080)
- AI agent: `npm run agent` from the repository root (http://127.0.0.1:8000)

Use the `.env.example` files for local configuration. Never commit real API keys, credentials, private datasets, or production secrets.

Use the .env.example files for local configuration. Never commit real API keys, credentials, private datasets, or production secrets.
