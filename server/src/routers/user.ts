import express from 'express'
import rateLimit from 'express-rate-limit'
import multer from 'multer'
import sharp from 'sharp'
import { auth } from '../middleware/auth.js'
import { User } from '../models/user.js'

export const userRouter = express.Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later.' }
})

userRouter.post('/api/users', authLimiter, async (req, res) => {
  const user = new User({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password
  })

  try {
    await user.save()
    const token = await user.generateAuthToken()
    res.status(201).send({ user, token })
  } catch (e) {
    const message =
      e instanceof Error && e.message.includes('duplicate key')
        ? 'An account with this email already exists.'
        : e instanceof Error
          ? e.message
          : 'Unable to create account.'
    res.status(400).send({ error: message })
  }
})

userRouter.post('/api/users/login', authLimiter, async (req, res) => {
  try {
    const user = await User.findByCredentials(req.body.email, req.body.password)
    const token = await user.generateAuthToken()
    res.send({ user, token })
  } catch {
    res.status(400).send({ error: 'Invalid email or password.' })
  }
})

userRouter.post('/api/users/logout', auth, async (req, res) => {
  try {
    req.user!.tokens = req.user!.tokens.filter((token) => token.token !== req.token)
    await req.user!.save()
    res.send()
  } catch {
    res.status(500).send()
  }
})

userRouter.post('/api/users/logoutAll', auth, async (req, res) => {
  try {
    req.user!.tokens = []
    await req.user!.save()
    res.send()
  } catch {
    res.status(500).send()
  }
})

userRouter.get('/api/users/me', auth, async (req, res) => {
  res.send(req.user)
})

userRouter.patch('/api/users/me', auth, async (req, res) => {
  const updates = Object.keys(req.body)
  const allowedUpdates = ['name', 'email', 'password']
  const isValidOperation = updates.every((update) => allowedUpdates.includes(update))

  if (!isValidOperation) {
    return res.status(400).send({ error: 'Invalid updates!' })
  }

  try {
    const user = req.user!
    updates.forEach((update) => {
      ;(user as unknown as Record<string, unknown>)[update] = req.body[update]
    })
    await user.save()
    res.send(user)
  } catch (e) {
    res.status(400).send({ error: e instanceof Error ? e.message : 'Unable to update profile.' })
  }
})

userRouter.delete('/api/users/me', auth, async (req, res) => {
  try {
    await req.user!.remove()
    res.send(req.user)
  } catch {
    res.status(500).send()
  }
})

const upload = multer({
  limits: {
    fileSize: 2 * 1024 * 1024
  },
  fileFilter(_req, file, cb) {
    if (!file.originalname.match(/\.(jpg|jpeg|png|webp)$/i)) {
      return cb(new Error('Please upload an image (jpg, png or webp).'))
    }
    cb(null, true)
  }
})

userRouter.post(
  '/api/users/me/avatar',
  auth,
  upload.single('avatar'),
  async (req: express.Request, res: express.Response) => {
    if (!req.file) {
      return res.status(400).send({ error: 'No file uploaded.' })
    }
    const buffer = await sharp(req.file.buffer).resize(250, 250).png().toBuffer()
    req.user!.avatar = buffer
    await req.user!.save()
    res.send()
  },
  (error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).send({ error: error.message })
  }
)

userRouter.delete('/api/users/me/avatar', auth, async (req, res) => {
  req.user!.avatar = undefined
  await req.user!.save()
  res.send()
})

userRouter.get('/api/users/:id/avatar', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user || !user.avatar) {
      throw new Error('Not found')
    }
    res.set('Content-Type', 'image/png')
    res.send(user.avatar)
  } catch {
    res.status(404).send()
  }
})
