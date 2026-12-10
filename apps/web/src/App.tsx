import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Session } from '@supabase/supabase-js'
import Landing from '@/pages/Landing'
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import { AppShell } from '@/components/layout/AppShell'
import Dashboard from '@/pages/Dashboard'
import Chat from '@/pages/Chat'

// Simple placeholder for remaining pages
function Placeholder({ title }: { title: string }) {
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">{title}</h1>
      <p className="text-muted-foreground">
        This module is part of the progressive implementation plan. Core schema and navigation are ready.
      </p>
    </div>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/agents" element={<Placeholder title="Agent Builder" />} />
        <Route path="/memory" element={<Placeholder title="Memory Center" />} />
        <Route path="/research" element={<Placeholder title="Research Workspace" />} />
        <Route path="/tasks" element={<Placeholder title="Task Automation" />} />
        <Route path="/activity" element={<Placeholder title="Activity History" />} />
        <Route path="/integrations" element={<Placeholder title="Connected Applications" />} />
        <Route path="/notifications" element={<Placeholder title="Notifications" />} />
        <Route path="/providers" element={<Placeholder title="API Provider Settings" />} />
        <Route path="/privacy" element={<Placeholder title="Privacy Center" />} />
        <Route path="/usage" element={<Placeholder title="Usage Dashboard" />} />
        <Route path="/settings" element={<Placeholder title="Settings" />} />
        <Route path="/admin" element={<Placeholder title="Admin Dashboard" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
