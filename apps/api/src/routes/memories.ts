import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { getSupabaseForUser } from '../utils/supabase.js'
import { getDefaultWorkspace } from '../services/agent.js'

const router = Router()

const createSchema = z.object({
  content: z.string().min(1).max(4000),
  memory_type: z.enum(['short_term', 'long_term', 'semantic', 'episodic', 'preference']),
  confidence: z.number().min(0).max(1).optional(),
  importance: z.number().min(0).max(1).optional(),
  is_sensitive: z.boolean().optional(),
  agent_id: z.string().uuid().optional().nullable(),
})

const updateSchema = z.object({
  content: z.string().min(1).max(4000).optional(),
  memory_type: z.enum(['short_term', 'long_term', 'semantic', 'episodic', 'preference']).optional(),
  confidence: z.number().min(0).max(1).optional(),
  importance: z.number().min(0).max(1).optional(),
  is_sensitive: z.boolean().optional(),
})

router.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })

    const type = req.query.type as string | undefined
    const q = (req.query.q as string | undefined)?.trim()
    const limit = Math.min(Number(req.query.limit) || 50, 200)
    const offset = Number(req.query.offset) || 0

    let query = supabase
      .from('memories')
      .select('id, content, memory_type, confidence, importance, is_sensitive, source, agent_id, created_at, updated_at', { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (type && type !== 'all') query = query.eq('memory_type', type)
    if (q) query = query.ilike('content', `%${q}%`)

    const { data, error, count } = await query
    if (error) return res.status(500).json({ error: error.message })
    res.json({ memories: data || [], total: count ?? 0, limit, offset })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', requireAuth, async (req: Request, res: Response) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() })
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const body = parsed.data
    const { data, error } = await supabase.from('memories').insert({
      workspace_id: workspaceId, user_id: userId, agent_id: body.agent_id ?? null,
      content: body.content, memory_type: body.memory_type,
      confidence: body.confidence ?? 0.9, importance: body.importance ?? 0.6,
      is_sensitive: body.is_sensitive ?? false, source: 'manual',
    }).select().single()
    if (error) return res.status(500).json({ error: error.message })
    res.status(201).json({ memory: data })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() })
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { data, error } = await supabase.from('memories').update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', req.params.id).eq('workspace_id', workspaceId).eq('user_id', userId).select().single()
    if (error || !data) return res.status(404).json({ error: error?.message || 'Not found' })
    res.json({ memory: data })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { error } = await supabase.from('memories').delete()
      .eq('id', req.params.id).eq('workspace_id', workspaceId).eq('user_id', userId)
    if (error) return res.status(500).json({ error: error.message })
    res.json({ ok: true })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/', requireAuth, async (req: Request, res: Response) => {
  const ids = z.array(z.string().uuid()).safeParse(req.body?.ids)
  if (!ids.success || ids.data.length === 0) return res.status(400).json({ error: 'ids array required' })
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { error } = await supabase.from('memories').delete()
      .eq('workspace_id', workspaceId).eq('user_id', userId).in('id', ids.data)
    if (error) return res.status(500).json({ error: error.message })
    res.json({ ok: true, deleted: ids.data.length })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/export/json', requireAuth, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabaseForUser(req.accessToken!)
    const userId = req.user!.id
    const workspaceId = await getDefaultWorkspace(supabase, userId)
    if (!workspaceId) return res.status(400).json({ error: 'No workspace' })
    const { data, error } = await supabase.from('memories')
      .select('id, content, memory_type, confidence, importance, is_sensitive, source, created_at, updated_at')
      .eq('workspace_id', workspaceId).eq('user_id', userId).order('created_at', { ascending: true })
    if (error) return res.status(500).json({ error: error.message })
    res.setHeader('Content-Disposition', 'attachment; filename="nexa-memories.json"')
    res.json({ exported_at: new Date().toISOString(), count: data?.length ?? 0, memories: data || [] })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

export default router
