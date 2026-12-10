import { supabase } from './supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

export interface StreamChatParams {
  message: string
  conversationId?: string
  agentId?: string
  provider?: 'openai' | 'gemini'
  model?: string
  onToken: (token: string) => void
  onMeta?: (meta: { conversationId?: string; provider?: string; model?: string }) => void
  onDone?: (result: { conversationId?: string; messageId?: string; content?: string }) => void
  onError?: (error: string) => void
  signal?: AbortSignal
}

export async function streamChat(params: StreamChatParams): Promise<void> {
  const token = await getAccessToken()
  if (!token) {
    params.onError?.('Not authenticated. Please sign in.')
    return
  }

  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      message: params.message,
      conversationId: params.conversationId,
      agentId: params.agentId,
      provider: params.provider,
      model: params.model,
      stream: true,
    }),
    signal: params.signal,
  })

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`
    try {
      const body = await res.json()
      errMsg = body.error || errMsg
      if (body.code === 'MISSING_API_KEY') {
        errMsg =
          body.error +
          ' Add your key in API Providers, or set OPENAI_API_KEY / GOOGLE_GEMINI_API_KEY on the server.'
      }
    } catch {
      /* ignore */
    }
    params.onError?.(errMsg)
    return
  }

  if (!res.body) {
    params.onError?.('No response body')
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (!payload || payload === '[DONE]') continue

      try {
        const chunk = JSON.parse(payload) as {
          type: string
          content?: string
          conversationId?: string
          messageId?: string
          error?: string
          provider?: string
          model?: string
        }

        if (chunk.type === 'token' && chunk.content) {
          params.onToken(chunk.content)
        } else if (chunk.type === 'meta') {
          params.onMeta?.({
            conversationId: chunk.conversationId,
            provider: chunk.provider,
            model: chunk.model,
          })
        } else if (chunk.type === 'done') {
          params.onDone?.({
            conversationId: chunk.conversationId,
            messageId: chunk.messageId,
            content: chunk.content,
          })
        } else if (chunk.type === 'error') {
          params.onError?.(chunk.error || 'Stream error')
        }
      } catch {
        // skip malformed chunks
      }
    }
  }
}
