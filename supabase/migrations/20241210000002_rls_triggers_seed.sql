-- NEXA AI — Schema part 2: notifications, indexes, RLS, triggers, seed tools

-- ============================================================
-- NOTIFICATIONS, USAGE, AUDIT
-- ============================================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  type TEXT,
  title TEXT,
  body TEXT,
  link TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT,
  model TEXT,
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  cost_usd NUMERIC(10,6) DEFAULT 0,
  action TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id UUID,
  metadata JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.security_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_workspaces_owner ON public.workspaces(owner_id);
CREATE INDEX idx_agents_workspace ON public.agents(workspace_id);
CREATE INDEX idx_conversations_workspace ON public.conversations(workspace_id);
CREATE INDEX idx_conversations_user ON public.conversations(user_id);
CREATE INDEX idx_memories_workspace ON public.memories(workspace_id);
CREATE INDEX idx_memories_user ON public.memories(user_id);
CREATE INDEX idx_memories_type ON public.memories(memory_type);
CREATE INDEX idx_tasks_workspace ON public.tasks(workspace_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_usage_logs_workspace_date ON public.usage_logs(workspace_id, created_at);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.execution_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Members can view workspace" ON public.workspaces
  FOR SELECT USING (public.is_workspace_member(id));
CREATE POLICY "Owners can manage workspace" ON public.workspaces
  FOR ALL USING (owner_id = auth.uid());

CREATE POLICY "Members can view membership" ON public.workspace_members
  FOR SELECT USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage agents" ON public.agents
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage agent_settings" ON public.agent_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.agents a WHERE a.id = agent_id AND public.is_workspace_member(a.workspace_id))
  );

CREATE POLICY "Workspace members can manage conversations" ON public.conversations
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Users can manage own messages via conversation" ON public.messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND public.is_workspace_member(c.workspace_id)
    )
  );

CREATE POLICY "Workspace members can manage memories" ON public.memories
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage memory_embeddings" ON public.memory_embeddings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.memories m WHERE m.id = memory_id AND public.is_workspace_member(m.workspace_id))
  );

CREATE POLICY "Workspace members can manage documents" ON public.documents
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage document_chunks" ON public.document_chunks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.documents d WHERE d.id = document_id AND public.is_workspace_member(d.workspace_id))
  );

CREATE POLICY "Workspace members can manage integrations" ON public.integrations
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Users can manage own credentials" ON public.provider_credentials
  FOR ALL USING (user_id = auth.uid() AND public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage tasks" ON public.tasks
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can manage task_schedules" ON public.task_schedules
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can view task_runs" ON public.task_runs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND public.is_workspace_member(t.workspace_id))
  );

CREATE POLICY "Workspace members can view execution_steps" ON public.execution_steps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.task_runs tr
      JOIN public.tasks t ON t.id = tr.task_id
      WHERE tr.id = task_run_id AND public.is_workspace_member(t.workspace_id)
    )
  );

CREATE POLICY "Users can manage own approvals" ON public.approvals
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can manage own notifications" ON public.notifications
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can view own usage" ON public.usage_logs
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view own audit logs" ON public.audit_logs
  FOR SELECT USING (user_id = auth.uid());

-- ============================================================
-- TRIGGERS: auto-create profile + default workspace on signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_workspace_id UUID;
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  );

  INSERT INTO public.workspaces (owner_id, name, slug)
  VALUES (NEW.id, 'Personal Workspace', 'ws-' || substr(NEW.id::text, 1, 8))
  RETURNING id INTO new_workspace_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (new_workspace_id, NEW.id, 'owner');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_workspaces_updated_at BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_agents_updated_at BEFORE UPDATE ON public.agents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_conversations_updated_at BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_memories_updated_at BEFORE UPDATE ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- SEED SYSTEM TOOLS
-- ============================================================
INSERT INTO public.tools (name, description, category, requires_approval) VALUES
  ('web_search', 'Search the web for current information', 'research', false),
  ('browse_page', 'Navigate to a URL and extract content', 'browser', false),
  ('take_screenshot', 'Capture a screenshot of a webpage', 'browser', false),
  ('send_email', 'Send an email via connected Gmail', 'communication', true),
  ('create_calendar_event', 'Create a Google Calendar event', 'productivity', true),
  ('github_list_repos', 'List GitHub repositories', 'github', false),
  ('github_create_issue', 'Create a GitHub issue', 'github', true),
  ('memory_search', 'Search personal memories', 'memory', false),
  ('memory_store', 'Store a new memory (with consent)', 'memory', false),
  ('code_execute', 'Execute code in a sandboxed environment', 'code', true);
