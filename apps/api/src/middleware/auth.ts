import { Request, Response, NextFunction } from 'express'
import { getSupabaseAdmin } from '../utils/supabase.js'

export interface AuthUser {
  id: string
  email?: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      accessToken?: string
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' })
  }

  const token = header.slice(7)
  try {
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }
    req.user = { id: data.user.id, email: data.user.email }
    req.accessToken = token
    next()
  } catch (err: any) {
    console.error('Auth error:', err.message)
    return res.status(401).json({ error: 'Authentication failed' })
  }
}
