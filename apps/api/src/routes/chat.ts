import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { getSupabaseForUser } from '../utils/supabase.js'
import {
  getDefaultWorkspace,
  getAgentContext,
  getUserProviderKey,
  buildSystemPrompt,
} from '../services/agent.js'
import { retrieveMemories } from '../services/memory.js'
import {
  getOrCreateConversation,
  loadHistory,
  saveMessage,
  logUsage,
} from '../services/conversation.js'
import { streamCompletion, resolveApiKey } from '../providers/index.js'
import type { AIProvider, ChatMessage, StreamChunk } from '../types/chat.js'

const router = Router()

const chatBodySchema = z.object({
  message: z.string().min(1).max(32000),
  conversationId: z.string().uuid().optional(),
  agentId: z.string().uuid().optional(),
  provider: z.enum(['openai', 'gemini']).optional(),
  model: z.string().max(100).optional(),
  stream: z.boolean().optional().default(true),
})

function writeSSE(res: Response, chunk: StreamChunk) {
  res.write(`data: ${JSON.stringify(chunk)}\n\n`)
}

router.post('/', requireAuth, async (req: Request, res: Response) => {
  const parsed = chatBodySchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() })
  }

  const { message, conversationId, agentId, stream = true } = parsed.data
  const userId = req.user!.id
  const accessToken = req.accessToken!

  let supabase
  try {
    supabase = getSupabaseForUser(accessToken)
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }

  try {
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) {
      return res.status(400).json({ error: 'No workspace found. Complete signup first.' })
    }

    const agent = await getAgentContext(supabase, {
      agentId,
      workspaceId,
      userId,
    })

    const provider: AIProvider =
      (parsed.data.provider as AIProvider) || agent?.aiProvider || 'openai'
    const model =
      parsed.data.model ||
      agent?.modelName ||
      (provider === 'gemini' ? 'gemini-1.5-flash' : 'gpt-4o-mini')

    const userKey = await getUserProviderKey(supabase, {
      workspaceId,
      userId,
      provider,
    })

    let apiKey: string
    try {
      apiKey = resolveApiKey(provider, userKey)
    } catch (err: any) {
      return res.status(400).json({
        error: err.message,
        code: 'MISSING_API_KEY',
        provider,
      })
    }

    const allowMemory = agent?.memoryPermissions?.semantic !== false
    const memories = allowMemory
      ? await retrieveMemories(supabase, {
          workspaceId,
          userId,
          query: message,
          limit: 8,
        })
      : []

    const systemPrompt = buildSystemPrompt(agent, memories)

    const convId = await getOrCreateConversation(supabase, {
      conversationId,
      workspaceId,
      userId,
      agentId: agent?.id,
      firstMessage: message,
    })

    const history = await loadHistory(supabase, convId)

    await saveMessage(supabase, {
      conversationId: convId,
      role: 'user',
      content: message,
    })

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ]

    if (!stream) {
      const { complete } = await import('../providers/index.js')
      const full = await complete({ provider, apiKey, model, messages })
      const msgId = await saveMessage(supabase, {
        conversationId: convId,
        role: 'assistant',
        content: full,
        model,
      })
      await logUsage(supabase, { workspaceId, userId, provider, model })
      return res.json({
        conversationId: convId,
        messageId: msgId,
        content: full,
        provider,
        model,
      })
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    res.flushHeaders?.()

    writeSSE(res, {
      type: 'meta',
      conversationId: convId,
      provider,
      model,
    })

    let fullResponse = ''
    let clientClosed = false

    req.on('close', () => {
      clientClosed = true
    })

    try {
      for await (const token of streamCompletion({
        provider,
        apiKey,
        model,
        messages,
      })) {
        if (clientClosed) break
        fullResponse += token
        writeSSE(res, { type: 'token', content: token })
      }

      if (!clientClosed && fullResponse) {
        const msgId = await saveMessage(supabase, {
          conversationId: convId,
          role: 'assistant',
          content: fullResponse,
          model,
        })
        await logUsage(supabase, {
          workspaceId,
          userId,
          provider,
          model,
          tokensOutput: Math.ceil(fullResponse.length / 4),
        })
        writeSSE(res, {
          type: 'done',
          conversationId: convId,
          messageId: msgId,
          content: fullResponse,
        })
      } else if (!clientClosed) {
        writeSSE(res, { type: 'done', conversationId: convId, content: '' })
      }
    } catch (streamErr: any) {
      console.error('Stream error:', streamErr)
      if (!clientClosed) {
        writeSSE(res, {
          type: 'error',
          error: streamErr.message || 'Streaming failed',
        })
      }
    }

    res.end()
  } catch (err: any) {
    console.error('Chat error:', err)
    if (!res.headersSent) {
      return res.status(500).json({ error: err.message || 'Internal server error' })
    }
    writeSSE(res, { type: 'error', error: err.message || 'Internal server error' })
    res.end()
  }
})

export default router
