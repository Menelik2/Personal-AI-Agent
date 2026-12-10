export type AIProvider = 'openai' | 'gemini'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ChatRequest {
  conversationId?: string
  agentId?: string
  message: string
  provider?: AIProvider
  model?: string
  stream?: boolean
}

export interface AgentContext {
  id: string
  name: string
  personality?: string | null
  communicationStyle?: string | null
  personalInstructions?: string | null
  preferredLanguage?: string | null
  goals?: string[] | null
  interests?: string[] | null
  aiProvider: AIProvider
  modelName: string
  memoryPermissions?: Record<string, boolean> | null
}

export interface MemoryItem {
  id: string
  content: string
  memoryType: string
  confidence: number
  importance: number
}

export interface StreamChunk {
  type: 'token' | 'done' | 'error' | 'meta'
  content?: string
  conversationId?: string
  messageId?: string
  error?: string
  model?: string
  provider?: string
}
