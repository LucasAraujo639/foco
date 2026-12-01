import { useDraggable } from '@dnd-kit/core'
import { Check, Clock, GripVertical, NotebookText, Play, Timer } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Task } from '../types.ts'
import { priorityStyle } from './ui.tsx'

interface Props {
  task: Task
  onOpen?: (t: Task) => void
  onStart?: (t: Task) => void
  onFinish?: (t: Task) => void
  overlay?: boolean
  big?: boolean
  footer?: ReactNode
}

export function TaskCard({ task, onOpen, onStart, onFinish, overlay, big, footer }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: { task }, disabled: overlay })
  const done = task.status === 'done'
  // En "Haciendo" el temporizador ya se ve en el pie de la tarjeta.
  const estimate = task.status === 'backlog' || task.status === 'today' ? task.timer?.estimate : undefined

  return (
    <div
      ref={setNodeRef}
      className={`group relative rounded-xl bg-white p-3 ring-1 ring-stone-200/80 transition dark:bg-stone-900 dark:ring-stone-800 ${
        overlay ? 'rotate-2 shadow-2xl ring-accent-300' : 'shadow-sm hover:shadow-md hover:ring-stone-300 dark:hover:ring-stone-700'
      } ${isDragging ? 'opacity-30' : ''} ${big ? 'p-4' : ''}`}
    >
      <div className="flex items-start gap-2">
      <button
        {...listeners}
        {...attributes}
        className="mt-0.5 -ml-1 cursor-grab touch-none rounded text-stone-300 hover:text-stone-500 active:cursor-grabbing dark:text-stone-600"
        aria-label="Arrastrar"
      >
        <GripVertical size={16} />
      </button>

      <button onClick={() => onOpen?.(task)} className="min-w-0 flex-1 text-left">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${priorityStyle[task.priority].dot}`} title={`Prioridad ${task.priority}`} />
          <span
            className={`truncate font-medium ${big ? 'text-base' : 'text-sm'} ${
              done ? 'text-stone-400 line-through decoration-stone-300' : 'text-stone-800 dark:text-stone-100'
            }`}
          >
            {task.title}
          </span>
        </div>
        {(task.block || estimate || task.notes) && (
          <div className="mt-1.5 flex items-center gap-3 pl-4 text-xs text-stone-400">
            {task.block && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {task.block.start} · {task.block.duration}′
              </span>
            )}
            {estimate && (
              <span className="inline-flex items-center gap-1" title="Temporizador">
                <Timer size={12} /> {estimate}′
              </span>
            )}
            {task.notes && <NotebookText size={12} aria-label="Tiene notas" />}
          </div>
        )}
      </button>

      {onStart && (
        <button
          onClick={() => onStart(task)}
          className="rounded-lg p-1.5 text-stone-400 opacity-0 transition group-hover:opacity-100 hover:bg-accent-50 hover:text-accent-600 dark:hover:bg-accent-900/40"
          title="Empezar ahora"
        >
          <Play size={15} />
        </button>
      )}
      {onFinish && (
        <button
          onClick={() => onFinish(task)}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
          title="Marcar como hecha"
        >
          <Check size={14} /> Listo
        </button>
      )}
      </div>
      {footer}
    </div>
  )
}
