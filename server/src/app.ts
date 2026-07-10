import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import './db/mongoose.js'
import { taskRouter } from './routers/task.js'
import { userRouter } from './routers/user.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const frontendDistPath = path.resolve(__dirname, '../../frontend/dist')

export function createApp() {
  const app = express()

  app.use(express.json())
  app.use(userRouter)
  app.use(taskRouter)

  app.use(express.static(frontendDistPath, { index: false }))
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).send({ error: 'Not found' })
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'), (error) => {
      if (error) {
        res.status(503).send('Frontend build not found. Run "npm run build:client".')
      }
    })
  })

  return app
}
