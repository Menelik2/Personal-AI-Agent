import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Bot, Brain, Shield, Zap, Globe, Lock } from 'lucide-react'

const features = [
  {
    icon: Bot,
    title: 'Personal AI Agents',
    description: 'Create agents with custom personality, goals, tools and autonomy levels.',
  },
  {
    icon: Brain,
    title: 'Advanced Memory',
    description: 'Semantic, episodic and preference memory with full user control and export.',
  },
  {
    icon: Zap,
    title: 'Autonomous Execution',
    description: 'Bounded agent loops with planning, tool use, checkpoints and approvals.',
  },
  {
    icon: Globe,
    title: 'Deep Research',
    description: 'Real web search, source comparison and cited research reports.',
  },
  {
    icon: Shield,
    title: 'Tenant Isolation',
    description: 'Row-level security, encrypted credentials and private workspaces.',
  },
  {
    icon: Lock,
    title: 'Privacy First',
    description: 'You own your data. Review, correct or delete memories at any time.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gold-gradient flex items-center justify-center">
              <span className="text-background font-bold text-sm">N</span>
            </div>
            <span className="font-semibold text-xl text-gold-gradient">NEXA AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button>Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            Your <span className="text-gold-gradient">Autonomous</span>
            <br />Personal AI Agent
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Build, customize and run personal AI agents with long-term memory,
            proactive tasks, deep research and secure multi-tenant isolation.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="px-8">
                Start building free
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">
                Sign in
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Platform capabilities</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once: true }}
              className="p-6 rounded-xl border border-border bg-surface hover:border-primary/40 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <p>NEXA AI — Autonomous Personal AI Agent Platform. Not affiliated with OpenAI.</p>
      </footer>
    </div>
  )
}
