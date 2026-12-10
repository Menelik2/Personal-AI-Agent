# NEXA AI — Autonomous Personal AI Agent Platform

Production-oriented multi-tenant personal AI agent platform.

**Not affiliated with OpenAI.** Inspired by modern agent capabilities, built independently.

## Current Status (MVP Foundation)

| Area | Status |
|------|--------|
| Monorepo (Turbo + pnpm) | ✅ |
| Frontend (React + Vite + TS + Tailwind + black/gold UI) | ✅ |
| Landing, Auth (email + Google OAuth), Dashboard, Chat shell | ✅ |
| Collapsible sidebar + all planned routes | ✅ |
| PWA support | ✅ |
| Full PostgreSQL schema + RLS + pgvector | ✅ |
| Auto profile + workspace on signup | ✅ |
| Backend streaming / agent loop / browser workers | ⏳ Next phase |
| Memory pipeline, background jobs, integrations | ⏳ Next phase |

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Shadcn-style components, PWA
- **Backend**: Node.js + TypeScript (planned), Supabase (Auth, Postgres, Storage, Realtime, Cron/Queues)
- **AI**: OpenAI + Google Gemini (user-supplied keys, encrypted)
- **Memory**: pgvector + hybrid search
- **Workers**: Isolated Playwright (planned)
- **Deploy**: Vercel + GitHub Actions + Supabase

## Design System

| Token | Value |
|-------|-------|
| Background | `#0B0D12` |
| Surface | `#161B24` |
| Primary (Gold) | `#D4AF37` |
| Text | `#F8FAFC` |
| Success | `#22C55E` |

## Quick Start

### 1. Prerequisites

- Node.js ≥ 20
- pnpm (`npm i -g pnpm`)
- Supabase account (free tier works)

### 2. Clone & Install

```bash
git clone https://github.com/Menelik2/Personal-AI-Agent.git
cd Personal-AI-Agent
pnpm install
```

### 3. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Enable the **vector** extension (Database → Extensions)
3. Run the migration:

```bash
# Option A: Supabase CLI
npx supabase db push

# Option B: Paste the SQL from
# supabase/migrations/20241210000001_initial_schema.sql
# into the Supabase SQL Editor and run it.
```

4. Enable Email + Google auth providers in Authentication → Providers
5. Copy project URL and anon key

### 4. Environment

```bash
cp .env.example .env
# Edit .env and set:
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...
```

### 5. Run Frontend

```bash
cd apps/web
pnpm install
pnpm dev
```

Open http://localhost:5173

## Project Structure

```
nexa-ai/
├── apps/
│   ├── web/                 # React + Vite frontend (MVP ready)
│   └── api/                 # Backend (next phase)
├── packages/
│   └── shared/              # Shared types & utilities
├── supabase/
│   └── migrations/          # SQL schema + RLS
├── docs/
├── .github/workflows/       # CI/CD
├── .env.example
└── README.md
```

## Database Highlights

- Multi-tenant workspaces with membership
- Agents + rich `agent_settings`
- Conversations / messages
- Memories + `memory_embeddings` (pgvector HNSW)
- Documents + chunks for RAG
- Integrations & encrypted `provider_credentials`
- Tasks, schedules, runs, execution steps, approvals
- Notifications, usage logs, audit logs, security events
- Full Row Level Security — no cross-tenant leakage
- Auto-create profile + personal workspace on signup

## Security Principles

- Server-side authorization + RLS
- Encrypted storage of user API keys
- Never expose service-role key to the browser
- Prompt-injection defenses & tool permission checks
- SSRF protection for browser agent
- Explicit user approval for sensitive actions
- Audit + security event logging

## Roadmap (Progressive)

1. **Done** — Scaffold, design system, auth, dashboard, chat UI, full schema
2. **Next** — Backend API (streaming chat, provider abstraction, memory retrieval)
3. Agent builder UI + settings persistence
4. Memory center (review / edit / export / delete)
5. Background job system (Supabase Queues / Cron)
6. Deep research + browser worker
7. Integrations (Gmail, Calendar, GitHub, Telegram)
8. Admin dashboard, usage limits, full test suite
9. Production hardening & Vercel + worker deployment

## Language Support

English and Amharic (`preferred_language` on profiles and agents).

## License

Private / proprietary unless otherwise stated by the repository owner.

---

Built for real workflows. No fake AI responses or simulated integrations in the final product.
