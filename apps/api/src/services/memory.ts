import type { SupabaseClient } from '@supabase/supabase-js'
import type { MemoryItem } from '../types/chat.js'

/**
 * Retrieve relevant memories for a user/workspace.
 * MVP: keyword + recent high-importance memories.
 * Later: pgvector similarity search with embeddings.
 */
export async function retrieveMemories(
  supabase: SupabaseClient,
  params: {
    workspaceId: string
    userId: string
    query: string
    limit?: number
  }
): Promise<MemoryItem[]> {
  const limit = params.limit ?? 8
  const keywords = params.query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 6)

  const { data: recent, error } = await supabase
    .from('memories')
    .select('id, content, memory_type, confidence, importance')
    .eq('workspace_id', params.workspaceId)
    .eq('user_id', params.userId)
    .eq('is_sensitive', false)
    .order('importance', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit * 2)

  if (error) {
    console.error('Memory retrieval error:', error.message)
    return []
  }

  if (!recent?.length) return []

  const scored = recent.map((m) => {
    const lower = m.content.toLowerCase()
    let score = m.importance ?? 0.5
    for (const kw of keywords) {
      if (lower.includes(kw)) score += 0.15
    }
    return { ...m, score }
  })

  scored.sort((a, b) => b.score - a.score)

  return scored.slice(0, limit).map((m) => ({
    id: m.id,
    content: m.content,
    memoryType: m.memory_type,
    confidence: m.confidence ?? 0.8,
    importance: m.importance ?? 0.5,
  }))
}

export async function storeMemory(
  supabase: SupabaseClient,
  params: {
    workspaceId: string
    userId: string
    agentId?: string
    content: string
    memoryType: string
    source?: string
    sourceMessageId?: string
    confidence?: number
  }
) {
  const { error } = await supabase.from('memories').insert({
    workspace_id: params.workspaceId,
    user_id: params.userId,
    agent_id: params.agentId ?? null,
    memory_type: params.memoryType,
    content: params.content,
    source: params.source ?? 'chat',
    source_message_id: params.sourceMessageId ?? null,
    confidence: params.confidence ?? 0.7,
    importance: 0.5,
    is_sensitive: false,
  })

  if (error) console.error('Store memory error:', error.message)
}
