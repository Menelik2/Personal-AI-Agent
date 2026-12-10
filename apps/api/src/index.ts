/**
 * NEXA AI — API Server (MVP skeleton)
 *
 * Next implementation steps:
 * - /api/chat  (streaming with provider abstraction + memory injection)
 * - /api/agents
 * - /api/memories
 * - /api/tasks
 * - Tool execution + approval flow
 * - Credential encryption/decryption helpers
 */

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

const app = express()
const PORT = process.env.PORT || 3001

app.use(helmet())
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '2mb' }))

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'nexa-api',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/status', (_req, res) => {
  res.json({
    message: 'NEXA AI API is running. Full agent endpoints coming in the next phase.',
    features: {
      chat_streaming: 'planned',
      memory_engine: 'planned',
      autonomous_tasks: 'planned',
      browser_agent: 'planned',
    },
  })
})

app.listen(PORT, () => {
  console.log(`NEXA API listening on http://localhost:${PORT}`)
})
