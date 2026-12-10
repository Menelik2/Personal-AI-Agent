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
        errMsg = body.error + ' Add your key in API Providers, or set OPENAI_API_KEY / GOOGLE_GEMINI_API_KEY on the server.'
      }
    } catch { /* ignore */ }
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
          type: string; content?: string; conversationId?: string; messageId?: string
          error?: string; provider?: string; model?: string
        }
        if (chunk.type === 'token' && chunk.content) params.onToken(chunk.content)
        else if (chunk.type === 'meta') params.onMeta?.({ conversationId: chunk.conversationId, provider: chunk.provider, model: chunk.model })
        else if (chunk.type === 'done') params.onDone?.({ conversationId: chunk.conversationId, messageId: chunk.messageId, content: chunk.content })
        else if (chunk.type === 'error') params.onError?.(chunk.error || 'Stream error')
      } catch { /* skip */ }
    }
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getAccessToken()
  if (!token) throw new Error('Not authenticated')
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Request failed (${res.status})`)
  }
  return res.json()
}

export interface AgentSettings {
  personality?: string | null
  communication_style?: string | null
  preferred_language?: string
  personal_instructions?: string | null
  goals?: string[] | null
  interests?: string[] | null
  ai_provider?: 'openai' | 'gemini'
  model_name?: string
  enabled_tools?: string[] | null
  memory_permissions?: { short_term?: boolean; long_term?: boolean; semantic?: boolean } | null
  autonomy_level?: 'manual' | 'assisted' | 'autonomous'
  daily_execution_limit?: number
  daily_spending_limit_usd?: number
}

export interface Agent {
  id: string
  name: string
  description?: string | null
  avatar_url?: string | null
  is_default?: boolean
  status?: string
  created_at?: string
  agent_settings?: AgentSettings | AgentSettings[] | null
}

export function normalizeSettings(agent: Agent): AgentSettings {
  const s = agent.agent_settings
  if (Array.isArray(s)) return s[0] || {}
  return s || {}
}

export async function listAgents() {
  return apiFetch<{ agents: Agent[] }>('/api/agents')
}

export async function createAgent(body: { name: string; description?: string; is_default?: boolean; settings?: AgentSettings }) {
  return apiFetch<{ agent: Agent }>('/api/agents', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateAgent(id: string, body: Partial<{ name: string; description: string; is_default: boolean; status: string; settings: AgentSettings }>) {
  return apiFetch<{ agent: Agent }>(`/api/agents/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export async function deleteAgent(id: string) {
  return apiFetch<{ ok: boolean }>(`/api/agents/${id}`, { method: 'DELETE' })
}

export interface Memory {
  id: string
  content: string
  memory_type: string
  confidence: number
  importance: number
  is_sensitive: boolean
  source?: string
  created_at: string
  updated_at: string
}

export async function listMemories(params?: { type?: string; q?: string; limit?: number; offset?: number }) {
  const sp = new URLSearchParams()
  if (params?.type) sp.set('type', params.type)
  if (params?.q) sp.set('q', params.q)
  if (params?.limit) sp.set('limit', String(params.limit))
  if (params?.offset) sp.set('offset', String(params.offset))
  const qs = sp.toString()
  return apiFetch<{ memories: Memory[]; total: number }>(`/api/memories${qs ? `?${qs}` : ''}`)
}

export async function createMemory(body: { content: string; memory_type: string; confidence?: number; importance?: number; is_sensitive?: boolean }) {
  return apiFetch<{ memory: Memory }>('/api/memories', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateMemory(id: string, body: Partial<{ content: string; memory_type: string; confidence: number; importance: number; is_sensitive: boolean }>) {
  return apiFetch<{ memory: Memory }>(`/api/memories/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export async function deleteMemory(id: string) {
  return apiFetch<{ ok: boolean }>(`/api/memories/${id}`, { method: 'DELETE' })
}

export async function deleteMemories(ids: string[]) {
  return apiFetch<{ ok: boolean }>('/api/memories', { method: 'DELETE', body: JSON.stringify({ ids }) })
}

export async function exportMemories() {
  return apiFetch<{ exported_at: string; count: number; memories: Memory[] }>('/api/memories/export/json')
}
