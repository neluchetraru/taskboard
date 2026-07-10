import mongoose, { Types } from 'mongoose'

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export interface ITask {
  _id: Types.ObjectId
  description: string
  status: TaskStatus
  order: number
  dueDate?: Date
  owner: Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const taskSchema = new mongoose.Schema<ITask>(
  {
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'todo'
    },
    order: {
      type: Number,
      default: 0
    },
    dueDate: {
      type: Date
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
      index: true
    }
  },
  {
    timestamps: true
  }
)

taskSchema.index({ owner: 1, status: 1, order: 1 })

export const Task = mongoose.model<ITask>('Task', taskSchema)
