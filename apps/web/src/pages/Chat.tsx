import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Send, StopCircle, Bot, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: Date
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    if (!input.trim() || isStreaming) return

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      createdAt: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsStreaming(true)

    const assistantId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: 'assistant', content: '', createdAt: new Date() },
    ])

    try {
      await new Promise((r) => setTimeout(r, 800))

      const reply =
        '**NEXA AI is ready.**\n\n' +
        'To enable live responses:\n\n' +
        '1. Go to **API Providers** and add your OpenAI or Gemini key (encrypted at rest).\n' +
        '2. Create or select an agent in **Agent Builder**.\n' +
        '3. Return here — responses will stream with memory context, tool use indicators and citations.\n\n' +
        'The backend streaming endpoint and memory retrieval pipeline are part of the next implementation phase.'

      let current = ''
      for (const char of reply) {
        current += char
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: current } : m))
        )
        await new Promise((r) => setTimeout(r, 8))
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: 'Something went wrong. Please try again.' }
            : m
        )
      )
    } finally {
      setIsStreaming(false)
    }
  }

  function handleStop() {
    abortRef.current?.abort()
    setIsStreaming(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 border-b border-border px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={20} className="text-primary" />
          <span className="font-semibold">AI Chat</span>
        </div>
        <span className="text-xs text-muted-foreground">Model & agent selection coming next</span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <Bot size={48} className="mb-4 opacity-40 text-primary" />
            <p className="text-lg font-medium text-text">Start a conversation</p>
            <p className="text-sm mt-1 max-w-md">
              Your agent will use personal memory, tools and the models you configure.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn('flex gap-3 max-w-3xl', m.role === 'user' ? 'ml-auto flex-row-reverse' : '')}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                m.role === 'user' ? 'bg-primary/20' : 'bg-surface border border-border'
              )}
            >
              {m.role === 'user' ? <User size={16} /> : <Bot size={16} className="text-primary" />}
            </div>
            <div
              className={cn(
                'rounded-2xl px-4 py-3 text-sm leading-relaxed',
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface border border-border'
              )}
            >
              {m.role === 'assistant' ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || '…'}</ReactMarkdown>
                </div>
              ) : (
                m.content
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-4">
        <div className="max-w-3xl mx-auto flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Message your agent… (Shift+Enter for new line)"
            rows={1}
            className="flex-1 resize-none rounded-xl border border-border bg-input px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {isStreaming ? (
            <Button size="icon" variant="destructive" onClick={handleStop}>
              <StopCircle size={18} />
            </Button>
          ) : (
            <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
              <Send size={18} />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
