import type { AIProvider, ChatMessage } from '../types/chat.js'
import { streamOpenAI, completeOpenAI } from './openai.js'
import { streamGemini, completeGemini } from './gemini.js'

export async function* streamCompletion(params: {
  provider: AIProvider
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): AsyncGenerator<string, void, unknown> {
  if (params.provider === 'openai') {
    yield* streamOpenAI(params)
  } else if (params.provider === 'gemini') {
    yield* streamGemini(params)
  } else {
    throw new Error(`Unsupported provider: ${params.provider}`)
  }
}

export async function complete(params: {
  provider: AIProvider
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): Promise<string> {
  if (params.provider === 'openai') {
    return completeOpenAI(params)
  } else if (params.provider === 'gemini') {
    return completeGemini(params)
  }
  throw new Error(`Unsupported provider: ${params.provider}`)
}

/** Resolve API key: prefer user credential, fall back to server env */
export function resolveApiKey(
  provider: AIProvider,
  userEncryptedKey?: string | null
): string {
  if (userEncryptedKey && !userEncryptedKey.startsWith('enc:')) {
    return userEncryptedKey
  }

  if (provider === 'openai') {
    const key = process.env.OPENAI_API_KEY
    if (!key) throw new Error('No OpenAI API key configured. Add one in API Providers or set OPENAI_API_KEY.')
    return key
  }

  if (provider === 'gemini') {
    const key = process.env.GOOGLE_GEMINI_API_KEY || process.env.GEMINI_API_KEY
    if (!key) throw new Error('No Gemini API key configured. Add one in API Providers or set GOOGLE_GEMINI_API_KEY.')
    return key
  }

  throw new Error(`Unknown provider: ${provider}`)
}
