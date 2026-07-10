import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import AddTask from '@/components/board/AddTask'
import TaskCard from '@/components/board/TaskCard'
import { cn } from '@/lib/utils'
import type { Task, TaskStatus } from '@/types/api'

type ColumnProps = {
  status: TaskStatus
  title: string
  tasks: Task[]
  onCreate: (status: TaskStatus, description: string) => Promise<void>
  onUpdate: (id: string, patch: { description?: string; dueDate?: string | null }) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

const DOT_COLORS: Record<TaskStatus, string> = {
  todo: 'bg-zinc-400',
  doing: 'bg-blue-500',
  done: 'bg-green-500'
}

export default function Column({ status, title, tasks, onCreate, onUpdate, onDelete }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex min-h-0 flex-col rounded-xl border border-zinc-200 bg-zinc-50 transition-colors',
        isOver && 'border-zinc-400 bg-zinc-100'
      )}
    >
      <header className="flex items-center gap-2 px-4 py-3">
        <span className={cn('size-2.5 rounded-full', DOT_COLORS[status])} />
        <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
        <span className="ml-auto rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-600">
          {tasks.length}
        </span>
      </header>

      <div className="flex min-h-16 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
        <SortableContext items={tasks.map((task) => task._id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </SortableContext>
      </div>

      <div className="border-t border-zinc-200 p-3">
        <AddTask onAdd={(description) => onCreate(status, description)} />
      </div>
    </section>
  )
}
