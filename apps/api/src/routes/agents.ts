import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { getSupabaseForUser } from '../utils/supabase.js'
import { getDefaultWorkspace } from '../services/agent.js'

const router = Router()

const settingsSchema = z.object({
  personality: z.string().max(2000).optional().nullable(),
  communication_style: z.string().max(500).optional().nullable(),
  preferred_language: z.enum(['en', 'am']).optional(),
  personal_instructions: z.string().max(8000).optional().nullable(),
  goals: z.array(z.string().max(200)).max(20).optional().nullable(),
  interests: z.array(z.string().max(100)).max(30).optional().nullable(),
  ai_provider: z.enum(['openai', 'gemini']).optional(),
  model_name: z.string().max(100).optional(),
  enabled_tools: z.array(z.string()).optional().nullable(),
  memory_permissions: z.object({
    short_term: z.boolean().optional(),
    long_term: z.boolean().optional(),
    semantic: z.boolean().optional(),
  }).optional().nullable(),
  autonomy_level: z.enum(['manual', 'assisted', 'autonomous']).optional(),
  daily_execution_limit: z.number().int().min(0).max(10000).optional(),
  daily_spending_limit_usd: z.number().min(0).max(10000).optional(),
})

const createAgentSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  avatar_url: z.string().url().optional().nullable().or(z.literal('')),
  is_default: z.boolean().optional(),
  settings: settingsSchema.optional(),
})

const updateAgentSchema = createAgentSchema.partial().extend({
  status: z.enum(['active', 'paused', 'archived']).optional(),
})

router.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const workspaceId = await getDefaultWorkspace(supabase, req.user!.id)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { data: agents, error } = await supabase.from('agents')
      .select('*, agent_settings(*)').eq('workspace_id', workspaceId)
      .neq('status', 'archived').order('created_at', { ascending: true })
    if (error) return res.status(500).json({ error: error.message })
    res.json({ agents: agents || [] })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const workspaceId = await getDefaultWorkspace(supabase, req.user!.id)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { data, error } = await supabase.from('agents')
      .select('*, agent_settings(*)').eq('id', req.params.id)
      .eq('workspace_id', workspaceId).single()
    if (error || !data) return res.status(404).json({ error: 'Agent not found' })
    res.json({ agent: data })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', requireAuth, async (req: Request, res: Response) => {
  const parsed = createAgentSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() })
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { name, description, avatar_url, is_default, settings } = parsed.data
    if (is_default) {
      await supabase.from('agents').update({ is_default: false }).eq('workspace_id', workspaceId)
    }
    const { data: agent, error } = await supabase.from('agents').insert({
      workspace_id: workspaceId, created_by: userId, name,
      description: description || null, avatar_url: avatar_url || null,
      is_default: is_default ?? false, status: 'active',
    }).select().single()
    if (error || !agent) return res.status(500).json({ error: error?.message || 'Create failed' })
    const s = settings || {}
    const { data: agentSettings, error: sErr } = await supabase.from('agent_settings').insert({
      agent_id: agent.id,
      personality: s.personality ?? null,
      communication_style: s.communication_style ?? null,
      preferred_language: s.preferred_language ?? 'en',
      personal_instructions: s.personal_instructions ?? null,
      goals: s.goals ?? [],
      interests: s.interests ?? [],
      ai_provider: s.ai_provider ?? 'openai',
      model_name: s.model_name ?? 'gpt-4o-mini',
      enabled_tools: s.enabled_tools ?? [],
      memory_permissions: s.memory_permissions ?? { short_term: true, long_term: true, semantic: true },
      autonomy_level: s.autonomy_level ?? 'assisted',
      daily_execution_limit: s.daily_execution_limit ?? 50,
      daily_spending_limit_usd: s.daily_spending_limit_usd ?? 5,
    }).select().single()
    if (sErr) console.error('Settings insert error:', sErr.message)
    res.status(201).json({ agent: { ...agent, agent_settings: agentSettings } })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  const parsed = updateAgentSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() })
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const agentId = req.params.id
    const { settings, ...agentFields } = parsed.data
    if (agentFields.is_default) {
      await supabase.from('agents').update({ is_default: false }).eq('workspace_id', workspaceId)
    }
    const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (agentFields.name !== undefined) updatePayload.name = agentFields.name
    if (agentFields.description !== undefined) updatePayload.description = agentFields.description
    if (agentFields.avatar_url !== undefined) updatePayload.avatar_url = agentFields.avatar_url || null
    if (agentFields.is_default !== undefined) updatePayload.is_default = agentFields.is_default
    if (agentFields.status !== undefined) updatePayload.status = agentFields.status
    if (Object.keys(updatePayload).length > 1) {
      const { error } = await supabase.from('agents').update(updatePayload)
        .eq('id', agentId).eq('workspace_id', workspaceId)
      if (error) return res.status(500).json({ error: error.message })
    }
    if (settings) {
      const { error: sErr } = await supabase.from('agent_settings')
        .update({ ...settings, updated_at: new Date().toISOString() }).eq('agent_id', agentId)
      if (sErr) return res.status(500).json({ error: sErr.message })
    }
    const { data } = await supabase.from('agents').select('*, agent_settings(*)').eq('id', agentId).single()
    res.json({ agent: data })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const workspaceId = await getDefaultWorkspace(supabase, req.user!.id)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { error } = await supabase.from('agents')
      .update({ status: 'archived', is_default: false })
      .eq('id', req.params.id).eq('workspace_id', workspaceId)
    if (error) return res.status(500).json({ error: error.message })
    res.json({ ok: true })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

export default router
