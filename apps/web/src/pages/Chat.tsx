import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Send, StopCircle, Bot, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { streamChat } from '@/lib/api'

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
  const [conversationId, setConversationId] = useState<string | undefined>()
  const [activeModel, setActiveModel] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    if (!input.trim() || isStreaming) return

    const text = input.trim()
    setInput('')
    setError(null)

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      createdAt: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setIsStreaming(true)

    const assistantId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: 'assistant', content: '', createdAt: new Date() },
    ])

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamChat({
        message: text,
        conversationId,
        signal: controller.signal,
        onMeta: (meta) => {
          if (meta.conversationId) setConversationId(meta.conversationId)
          if (meta.model) setActiveModel(meta.model)
        },
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + token } : m
            )
          )
        },
        onDone: (result) => {
          if (result.conversationId) setConversationId(result.conversationId)
          if (result.content !== undefined) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: result.content || m.content } : m
              )
            )
          }
        },
        onError: (err) => {
          setError(err)
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: m.content || `**Error:** ${err}` }
                : m
            )
          )
        },
      })
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Request failed')
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content || `**Error:** ${err.message || 'Request failed'}` }
              : m
          )
        )
      }
    } finally {
      setIsStreaming(false)
      abortRef.current = null
    }
  }

  function handleStop() {
    abortRef.current?.abort()
    setIsStreaming(false)
  }

  function handleNewChat() {
    setMessages([])
    setConversationId(undefined)
    setActiveModel(undefined)
    setError(null)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 border-b border-border px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={20} className="text-primary" />
          <span className="font-semibold">AI Chat</span>
          {activeModel && (
            <span className="text-xs text-muted-foreground ml-2 px-2 py-0.5 rounded-full bg-muted">
              {activeModel}
            </span>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={handleNewChat}>
          New chat
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <Bot size={48} className="mb-4 opacity-40 text-primary" />
            <p className="text-lg font-medium text-text">Start a conversation</p>
            <p className="text-sm mt-1 max-w-md">
              Your agent uses personal memory and the models you configure.
              Set OPENAI_API_KEY or GOOGLE_GEMINI_API_KEY on the API server, or add keys in API Providers.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'flex gap-3 max-w-3xl',
              m.role === 'user' ? 'ml-auto flex-row-reverse' : ''
            )}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                m.role === 'user' ? 'bg-primary/20' : 'bg-surface border border-border'
              )}
            >
              {m.role === 'user' ? (
                <User size={16} />
              ) : (
                <Bot size={16} className="text-primary" />
              )}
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
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {m.content || (isStreaming ? '…' : '')}
                  </ReactMarkdown>
                </div>
              ) : (
                m.content
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-6 pb-2">
          <div className="max-w-3xl mx-auto text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
            {error}
          </div>
        </div>
      )}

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
            disabled={isStreaming}
            className="flex-1 resize-none rounded-xl border border-border bg-input px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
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
