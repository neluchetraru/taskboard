import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { KanbanSquare, Loader2 } from 'lucide-react'
import Column from '@/components/board/Column'
import TaskCard from '@/components/board/TaskCard'
import UserMenu from '@/components/board/UserMenu'
import { api, clearToken } from '@/lib/api'
import type { Task, TaskStatus, User } from '@/types/api'

const COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: 'todo', title: 'To do' },
  { status: 'doing', title: 'In progress' },
  { status: 'done', title: 'Done' }
]

const STATUSES: TaskStatus[] = ['todo', 'doing', 'done']

function isStatus(value: string): value is TaskStatus {
  return (STATUSES as string[]).includes(value)
}

export default function BoardPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTask, setActiveTask] = useState<Task | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  useEffect(() => {
    Promise.all([api<User>('/api/users/me'), api<Task[]>('/api/tasks')])
      .then(([me, allTasks]) => {
        setUser(me)
        setTasks(allTasks)
      })
      .catch(() => {
        clearToken()
        navigate('/login', { replace: true })
      })
      .finally(() => setLoading(false))
  }, [navigate])

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = { todo: [], doing: [], done: [] }
    for (const task of tasks) {
      grouped[task.status].push(task)
    }
    for (const status of STATUSES) {
      grouped[status].sort((a, b) => a.order - b.order)
    }
    return grouped
  }, [tasks])

  const persistTask = useCallback((id: string, patch: Partial<Pick<Task, 'status' | 'order' | 'description' | 'dueDate'>>) => {
    api<Task>(`/api/tasks/${id}`, { method: 'PATCH', body: patch }).catch(() => {
      setError('Failed to save a change — refresh to see the latest state.')
    })
  }, [])

  const findColumn = (id: string): TaskStatus | undefined => {
    if (isStatus(id)) return id
    return tasks.find((task) => task._id === id)?.status
  }

  const onDragStart = (event: DragStartEvent) => {
    setActiveTask(tasks.find((task) => task._id === event.active.id) ?? null)
  }

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return
    const activeColumn = findColumn(String(active.id))
    const overColumn = findColumn(String(over.id))
    if (!activeColumn || !overColumn || activeColumn === overColumn) return

    // move card into the hovered column while dragging
    setTasks((current) =>
      current.map((task) =>
        task._id === active.id ? { ...task, status: overColumn } : task
      )
    )
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveTask(null)
    if (!over) return

    const activeId = String(active.id)
    const column = findColumn(String(over.id))
    if (!column) return

    const columnTasks = tasksByStatus[column]
    const oldIndex = columnTasks.findIndex((task) => task._id === activeId)
    const overIndex = columnTasks.findIndex((task) => task._id === String(over.id))
    const targetIndex = overIndex === -1 ? columnTasks.length - 1 : overIndex

    const reordered =
      oldIndex === -1 ? columnTasks : arrayMove(columnTasks, oldIndex, targetIndex)

    const movedIndex = reordered.findIndex((task) => task._id === activeId)
    if (movedIndex === -1) return

    const before = reordered[movedIndex - 1]?.order
    const after = reordered[movedIndex + 1]?.order
    let newOrder: number
    if (before !== undefined && after !== undefined) newOrder = (before + after) / 2
    else if (before !== undefined) newOrder = before + 1000
    else if (after !== undefined) newOrder = after - 1000
    else newOrder = 1000

    setTasks((current) =>
      current.map((task) =>
        task._id === activeId ? { ...task, status: column, order: newOrder } : task
      )
    )
    persistTask(activeId, { status: column, order: newOrder })
  }

  const createTask = useCallback(async (status: TaskStatus, description: string) => {
    const task = await api<Task>('/api/tasks', { method: 'POST', body: { description, status } })
    setTasks((current) => [...current, task])
  }, [])

  const updateTask = useCallback(
    async (id: string, patch: { description?: string; dueDate?: string | null }) => {
      const updated = await api<Task>(`/api/tasks/${id}`, { method: 'PATCH', body: patch })
      setTasks((current) => current.map((task) => (task._id === id ? updated : task)))
    },
    []
  )

  const deleteTask = useCallback(async (id: string) => {
    await api(`/api/tasks/${id}`, { method: 'DELETE' })
    setTasks((current) => current.filter((task) => task._id !== id))
  }, [])

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-100">
        <Loader2 className="size-8 animate-spin text-zinc-400" />
      </main>
    )
  }

  return (
    <main className="flex h-screen flex-col bg-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-3">
        <div className="flex items-center gap-2 text-zinc-900">
          <KanbanSquare className="size-6" />
          <span className="text-lg font-semibold tracking-tight">taskboard</span>
        </div>
        {user ? <UserMenu user={user} /> : null}
      </header>

      {error ? (
        <p className="mx-6 mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-x-auto px-6 py-6 md:grid-cols-3">
          {COLUMNS.map(({ status, title }) => (
            <Column
              key={status}
              status={status}
              title={title}
              tasks={tasksByStatus[status]}
              onCreate={createTask}
              onUpdate={updateTask}
              onDelete={deleteTask}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} onUpdate={async () => {}} onDelete={async () => {}} overlay />
          ) : null}
        </DragOverlay>
      </DndContext>
    </main>
  )
}
