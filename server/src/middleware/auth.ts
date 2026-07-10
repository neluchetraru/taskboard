import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { User, UserDocument } from '../models/user.js'

declare global {
  namespace Express {
    interface Request {
      user?: UserDocument
      token?: string
    }
  }
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '')
    if (!token) {
      throw new Error('Missing token')
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { _id: string }
    const user = await User.findOne({ _id: decoded._id, 'tokens.token': token })

    if (!user) {
      throw new Error('User not found')
    }

    req.token = token
    req.user = user
    next()
  } catch {
    res.status(401).send({ error: 'Please authenticate.' })
  }
}
