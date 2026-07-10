import express from 'express'
import { auth } from '../middleware/auth.js'
import { Task, TASK_STATUSES, TaskStatus } from '../models/task.js'

export const taskRouter = express.Router()

const isValidStatus = (value: unknown): value is TaskStatus =>
  typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value)

taskRouter.post('/api/tasks', auth, async (req, res) => {
  const status: TaskStatus = isValidStatus(req.body.status) ? req.body.status : 'todo'

  try {
    const highestOrder = await Task.findOne({ owner: req.user!._id, status })
      .sort({ order: -1 })
      .select('order')

    const task = new Task({
      description: req.body.description,
      status,
      dueDate: req.body.dueDate ?? undefined,
      order: (highestOrder?.order ?? 0) + 1000,
      owner: req.user!._id
    })
    await task.save()
    res.status(201).send(task)
  } catch (e) {
    res.status(400).send({ error: e instanceof Error ? e.message : 'Unable to create task.' })
  }
})

// GET /api/tasks?status=todo
taskRouter.get('/api/tasks', auth, async (req, res) => {
  const filter: { owner: unknown; status?: TaskStatus } = { owner: req.user!._id }
  if (isValidStatus(req.query.status)) {
    filter.status = req.query.status
  }

  try {
    const tasks = await Task.find(filter).sort({ status: 1, order: 1 })
    res.send(tasks)
  } catch {
    res.status(500).send()
  }
})

taskRouter.get('/api/tasks/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user!._id })
    if (!task) {
      return res.status(404).send()
    }
    res.send(task)
  } catch {
    res.status(500).send()
  }
})

taskRouter.patch('/api/tasks/:id', auth, async (req, res) => {
  const allowedUpdates = ['description', 'status', 'order', 'dueDate']
  const updates = Object.keys(req.body)
  const isValidOperation = updates.every((update) => allowedUpdates.includes(update))

  if (!isValidOperation) {
    return res.status(400).send({ error: 'Invalid updates!' })
  }

  if ('status' in req.body && !isValidStatus(req.body.status)) {
    return res.status(400).send({ error: 'Invalid status.' })
  }

  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user!._id })
    if (!task) {
      return res.status(404).send()
    }
    updates.forEach((update) => {
      ;(task as unknown as Record<string, unknown>)[update] =
        update === 'dueDate' && !req.body.dueDate ? undefined : req.body[update]
    })
    await task.save()
    res.send(task)
  } catch (e) {
    res.status(400).send({ error: e instanceof Error ? e.message : 'Unable to update task.' })
  }
})

taskRouter.delete('/api/tasks/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user!._id })
    if (!task) {
      return res.status(404).send()
    }
    res.send(task)
  } catch {
    res.status(500).send()
  }
})
