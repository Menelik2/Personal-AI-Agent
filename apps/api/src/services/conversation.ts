import type { SupabaseClient } from '@supabase/supabase-js'
import type { ChatMessage } from '../types/chat.js'

export async function getOrCreateConversation(
  supabase: SupabaseClient,
  params: {
    conversationId?: string
    workspaceId: string
    userId: string
    agentId?: string
    firstMessage?: string
  }
): Promise<string> {
  if (params.conversationId) {
    const { data } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', params.conversationId)
      .eq('workspace_id', params.workspaceId)
      .eq('user_id', params.userId)
      .maybeSingle()

    if (data) return data.id
  }

  const title =
    params.firstMessage && params.firstMessage.length > 0
      ? params.firstMessage.slice(0, 80).replace(/\n/g, ' ')
      : 'New conversation'

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      workspace_id: params.workspaceId,
      user_id: params.userId,
      agent_id: params.agentId ?? null,
      title,
      status: 'active',
    })
    .select('id')
    .single()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create conversation')
  }

  return data.id
}

export async function loadHistory(
  supabase: SupabaseClient,
  conversationId: string,
  limit = 40
): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversationId)
    .in('role', ['user', 'assistant', 'system'])
    .order('created_at', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('Load history error:', error.message)
    return []
  }

  return (data || [])
    .filter((m) => m.content)
    .map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content as string,
    }))
}

export async function saveMessage(
  supabase: SupabaseClient,
  params: {
    conversationId: string
    role: 'user' | 'assistant' | 'system' | 'tool'
    content: string
    model?: string
    tokenCount?: number
  }
): Promise<string> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      role: params.role,
      content: params.content,
      model: params.model ?? null,
      token_count: params.tokenCount ?? null,
    })
    .select('id')
    .single()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save message')
  }

  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', params.conversationId)

  return data.id
}

export async function logUsage(
  supabase: SupabaseClient,
  params: {
    workspaceId: string
    userId: string
    provider: string
    model: string
    tokensInput?: number
    tokensOutput?: number
  }
) {
  await supabase.from('usage_logs').insert({
    workspace_id: params.workspaceId,
    user_id: params.userId,
    provider: params.provider,
    model: params.model,
    tokens_input: params.tokensInput ?? 0,
    tokens_output: params.tokensOutput ?? 0,
    action: 'chat',
  })
}
