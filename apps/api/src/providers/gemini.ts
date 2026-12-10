import { GoogleGenerativeAI } from '@google/generative-ai'
import type { ChatMessage } from '../types/chat.js'

function toGeminiHistory(messages: ChatMessage[]) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
  const history: { role: 'user' | 'model'; parts: { text: string }[] }[] = []

  for (const m of messages) {
    if (m.role === 'system') continue
    const role = m.role === 'assistant' ? 'model' : 'user'
    const last = history[history.length - 1]
    if (last && last.role === role) {
      last.parts[0].text += '\n\n' + m.content
    } else {
      history.push({ role, parts: [{ text: m.content }] })
    }
  }

  return { system, history }
}

export async function* streamGemini(params: {
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): AsyncGenerator<string, void, unknown> {
  const genAI = new GoogleGenerativeAI(params.apiKey)
  const { system, history } = toGeminiHistory(params.messages)

  if (history.length === 0) {
    yield 'No user message provided.'
    return
  }

  const last = history[history.length - 1]
  if (last.role !== 'user') {
    yield 'Expected last message to be from user.'
    return
  }

  const chatHistory = history.slice(0, -1)
  const model = genAI.getGenerativeModel({
    model: params.model,
    systemInstruction: system || undefined,
    generationConfig: {
      temperature: params.temperature ?? 0.7,
    },
  })

  const chat = model.startChat({ history: chatHistory })
  const result = await chat.sendMessageStream(last.parts[0].text)

  for await (const chunk of result.stream) {
    const text = chunk.text()
    if (text) yield text
  }
}

export async function completeGemini(params: {
  apiKey: string
  model: string
  messages: ChatMessage[]
  temperature?: number
}): Promise<string> {
  let full = ''
  for await (const token of streamGemini(params)) {
    full += token
  }
  return full
}
