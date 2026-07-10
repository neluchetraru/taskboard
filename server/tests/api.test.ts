import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'

process.env.MONGODB_URL = process.env.TEST_MONGODB_URL ?? 'mongodb://localhost:27018/taskboard-test'
process.env.JWT_SECRET = 'test-secret'

const { createApp } = await import('../src/app.js')
const { default: mongoose } = await import('mongoose')
const { User } = await import('../src/models/user.js')
const { Task } = await import('../src/models/task.js')

const app = createApp()

const credentials = { name: 'Test User', email: 'test@example.com', password: 'sup3rsecret' }
let token = ''

beforeAll(async () => {
  await mongoose.connection.asPromise()
  await User.deleteMany({})
  await Task.deleteMany({})
})

afterAll(async () => {
  await mongoose.disconnect()
})

describe('auth', () => {
  it('registers a new user and returns a token', async () => {
    const response = await request(app).post('/api/users').send(credentials).expect(201)
    expect(response.body.token).toBeDefined()
    expect(response.body.user.email).toBe(credentials.email)
    expect(response.body.user.password).toBeUndefined()
  })

  it('logs in with valid credentials', async () => {
    const response = await request(app)
      .post('/api/users/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200)
    token = response.body.token
  })

  it('rejects invalid credentials', async () => {
    await request(app)
      .post('/api/users/login')
      .send({ email: credentials.email, password: 'wrongpassword' })
      .expect(400)
  })

  it('rejects unauthenticated profile access', async () => {
    await request(app).get('/api/users/me').expect(401)
  })

  it('returns the profile with a valid token', async () => {
    const response = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
    expect(response.body.email).toBe(credentials.email)
  })
})

describe('tasks', () => {
  let taskId = ''

  it('creates a task defaulting to todo', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Write the README' })
      .expect(201)
    expect(response.body.status).toBe('todo')
    expect(response.body.order).toBeGreaterThan(0)
    taskId = response.body._id
  })

  it('moves a task to another column', async () => {
    const response = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'doing', order: 500 })
      .expect(200)
    expect(response.body.status).toBe('doing')
  })

  it('rejects an invalid status', async () => {
    await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'blocked' })
      .expect(400)
  })

  it("does not expose another user's tasks", async () => {
    const other = await request(app)
      .post('/api/users')
      .send({ name: 'Other', email: 'other@example.com', password: 'sup3rsecret' })
      .expect(201)

    const response = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${other.body.token}`)
      .expect(200)
    expect(response.body).toHaveLength(0)
  })

  it('deletes a task', async () => {
    await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
    const response = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
    expect(response.body).toHaveLength(0)
  })
})
