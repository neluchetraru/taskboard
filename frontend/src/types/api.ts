export type TaskStatus = 'todo' | 'doing' | 'done'

export type Task = {
  _id: string
  description: string
  status: TaskStatus
  order: number
  dueDate?: string
  createdAt: string
  updatedAt: string
}

export type User = {
  _id: string
  name: string
  email: string
  createdAt: string
}

export type AuthResponse = {
  user: User
  token: string
}
