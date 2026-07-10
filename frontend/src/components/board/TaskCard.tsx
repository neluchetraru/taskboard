import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, Check, Pencil, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { Task } from '@/types/api'

type TaskCardProps = {
  task: Task
  onUpdate: (id: string, patch: { description?: string; dueDate?: string | null }) => Promise<void>
  onDelete: (id: string) => Promise<void>
  overlay?: boolean
}

function dueDateBadge(task: Task) {
  if (!task.dueDate) return null
  const due = new Date(task.dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const isOverdue = due < today && task.status !== 'done'
  const label = due.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium',
        isOverdue ? 'bg-red-100 text-red-700' : 'bg-zinc-100 text-zinc-600'
      )}
    >
      <CalendarDays className="size-3" />
      {label}
    </span>
  )
}

export default function TaskCard({ task, onUpdate, onDelete, overlay }: TaskCardProps) {
  const [editing, setEditing] = useState(false)
  const [description, setDescription] = useState(task.description)
  const [dueDate, setDueDate] = useState(task.dueDate ? task.dueDate.slice(0, 10) : '')
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    disabled: editing
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  const save = async () => {
    const trimmed = description.trim()
    if (!trimmed) return
    await onUpdate(task._id, {
      description: trimmed,
      dueDate: dueDate || null
    })
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-zinc-300 bg-white p-3 shadow-sm">
        <Input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={500}
          autoFocus
        />
        <Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        <div className="flex justify-end gap-1">
          <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
            <X className="size-4" />
          </Button>
          <Button size="sm" onClick={() => void save()} disabled={!description.trim()}>
            <Check className="size-4" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'group flex cursor-grab flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-40',
        overlay && 'rotate-2 shadow-lg'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={cn(
            'text-sm text-zinc-800',
            task.status === 'done' && 'text-zinc-400 line-through'
          )}
        >
          {task.description}
        </p>
        {!overlay && (
          <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              title="Edit task"
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              onClick={(event) => {
                event.stopPropagation()
                setDescription(task.description)
                setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '')
                setEditing(true)
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              type="button"
              title="Delete task"
              className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
              onClick={(event) => {
                event.stopPropagation()
                void onDelete(task._id)
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
      </div>
      {dueDateBadge(task)}
    </div>
  )
}
