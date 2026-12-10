import OpenAI from 'openai'
import type { ChatMessage } from '../types/chat.js'

export async function* streamOpenAI(params: {
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): AsyncGenerator<string, void, unknown> {
  const client = new OpenAI({ apiKey: params.apiKey })

  const stream = await client.chat.completions.create({
    model: params.model,
    messages: params.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    stream: true,
    temperature: params.temperature ?? 0.7,
  })

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content
    if (delta) yield delta
  }
}

export async function completeOpenAI(params: {
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): Promise<string> {
  const client = new OpenAI({ apiKey: params.apiKey })
  const res = await client.chat.completions.create({
    model: params.model,
    messages: params.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    temperature: params.temperature ?? 0.7,
  })
  return res.choices[0]?.message?.content ?? ''
}
