/**
 * NEXA AI — API Server
 * Streaming chat, agents, memories, multi-tenant isolation.
 */

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import chatRouter from './routes/chat.js'
import agentsRouter from './routes/agents.js'
import memoriesRouter from './routes/memories.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173'

app.use(helmet({ contentSecurityPolicy: false }))
app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  })
)
app.use(express.json({ limit: '2mb' }))

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'nexa-api',
    version: '0.3.0',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/status', (_req, res) => {
  res.json({
    message: 'NEXA AI API is running.',
    features: {
      chat_streaming: true,
      agents: true,
      memories: true,
      providers: ['openai', 'gemini'],
      memory_engine: 'basic',
      autonomous_tasks: 'planned',
      browser_agent: 'planned',
    },
  })
})

app.use('/api/chat', chatRouter)
app.use('/api/agents', agentsRouter)
app.use('/api/memories', memoriesRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`NEXA API listening on http://localhost:${PORT}`)
  console.log(`  POST /api/chat`)
  console.log(`  CRUD /api/agents`)
  console.log(`  CRUD /api/memories`)
})
