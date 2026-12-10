import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Bot, MessageSquare, Brain, CalendarClock, Activity, Zap } from 'lucide-react'

const stats = [
  { label: 'Active Agents', value: '0', icon: Bot, color: 'text-primary' },
  { label: 'Conversations', value: '0', icon: MessageSquare, color: 'text-blue-400' },
  { label: 'Memories', value: '0', icon: Brain, color: 'text-purple-400' },
  { label: 'Scheduled Tasks', value: '0', icon: CalendarClock, color: 'text-success' },
]

export default function Dashboard() {
  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Your personal AI command center</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-3xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={s.color} size={28} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap size={20} className="text-primary" />
              Quick start
            </CardTitle>
            <CardDescription>Get the most out of NEXA AI</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 rounded-lg border border-border hover:border-primary/40 transition-colors">
              <p className="font-medium">1. Create your first agent</p>
              <p className="text-sm text-muted-foreground">Define personality, tools and autonomy level</p>
            </div>
            <div className="p-3 rounded-lg border border-border hover:border-primary/40 transition-colors">
              <p className="font-medium">2. Add your API keys</p>
              <p className="text-sm text-muted-foreground">Connect OpenAI or Gemini securely</p>
            </div>
            <div className="p-3 rounded-lg border border-border hover:border-primary/40 transition-colors">
              <p className="font-medium">3. Start a conversation</p>
              <p className="text-sm text-muted-foreground">Chat and let the agent learn your preferences</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity size={20} className="text-primary" />
              Recent activity
            </CardTitle>
            <CardDescription>Latest actions across your workspace</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Activity size={40} className="mb-3 opacity-40" />
              <p className="text-sm">No activity yet</p>
              <p className="text-xs mt-1">Start chatting or create a task to see activity here</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
