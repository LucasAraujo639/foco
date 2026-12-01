import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Priority, Status, Task } from '../types.ts'
import { PRESETS } from './TaskTimer.tsx'
import { Button, Modal, inputCls, priorityStyle } from './ui.tsx'

export type TaskDraft = { task?: Task; status: Status }
export type TaskForm = { title: string; notes: string; priority: Priority; start: string; duration: number; estimate: number | null }

interface Props {
  draft: TaskDraft | null
  onClose: () => void
  onSave: (data: TaskForm, draft: TaskDraft) => Promise<void>
  today: string
  onDelete: (t: Task) => Promise<void>
}

export function TaskModal({ draft, onClose, onSave, onDelete, today }: Props) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [priority, setPriority] = useState<Priority>('media')
  const [start, setStart] = useState('')
  const [duration, setDuration] = useState(30)
  const [estimate, setEstimate] = useState('')

  useEffect(() => {
    setTitle(draft?.task?.title ?? '')
    setNotes(draft?.task?.notes ?? '')
    setPriority(draft?.task?.priority ?? 'media')
    const b = draft?.task?.block
    setStart(b && b.date === today ? b.start : '')
    setDuration(b?.duration ?? 30)
    setEstimate(String(draft?.task?.timer?.estimate ?? ''))
  }, [draft, today])

  if (!draft) return null
  const editing = Boolean(draft.task)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    await onSave({ title, notes, priority, start, duration, estimate: Number(estimate) || null }, draft)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Editar tarea' : draft.status === 'today' ? 'Nueva tarea para hoy' : 'Anotar para después'}
      subtitle={editing ? `Nota en Obsidian: Tareas/${draft.task!.file}.md` : 'Sacala de tu cabeza. Vas a decidir cuándo hacerla más tarde.'}
    >
      <form onSubmit={submit} className="space-y-4">
        <input autoFocus className={inputCls} placeholder="¿Qué hay que hacer?" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea
          className={`${inputCls} min-h-24 resize-y`}
          placeholder="Notas, links, próximos pasos… (Markdown)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-stone-500">Prioridad</span>
          {(Object.keys(priorityStyle) as Priority[]).map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setPriority(p)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                priority === p
                  ? 'bg-stone-900 text-white ring-stone-900 dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-600 ring-stone-200 hover:ring-stone-300 dark:text-stone-300 dark:ring-stone-700'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${priorityStyle[p].dot}`} />
              {priorityStyle[p].label}
            </button>
          ))}
        </div>
        {draft.task?.status !== 'done' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-stone-500">Temporizador</span>
            {PRESETS.map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setEstimate(estimate === String(m) ? '' : String(m))}
                aria-pressed={estimate === String(m)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition ${
                  estimate === String(m)
                    ? 'bg-accent-600 text-white ring-accent-600'
                    : 'text-stone-600 ring-stone-200 hover:ring-stone-300 dark:text-stone-300 dark:ring-stone-700'
                }`}
              >
                {m}′
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={600}
              placeholder="min"
              aria-label="Minutos del temporizador"
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
              className={`${inputCls} !w-20 tabular-nums`}
            />
          </div>
        )}
        {draft.task?.status !== 'done' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-stone-500">Horario de hoy (opcional)</span>
            <input type="time" step={300} value={start} onChange={(e) => setStart(e.target.value)} className={`${inputCls} !w-28 tabular-nums`} />
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={`${inputCls} !w-24`} disabled={!start}>
              {[15, 30, 45, 60, 90, 120, 180].map((d) => (
                <option key={d} value={d}>
                  {d < 60 ? `${d} min` : `${d / 60} h`}
                </option>
              ))}
            </select>
            {start && (
              <button type="button" onClick={() => setStart('')} className="text-xs text-stone-400 hover:text-rose-500">
                Quitar
              </button>
            )}
          </div>
        )}
        <div className="flex items-center justify-between pt-2">
          {editing ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => confirm('¿Borrar esta tarea? También se borra su nota en Obsidian.') && onDelete(draft.task!)}
            >
              <Trash2 size={15} /> Borrar
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!title.trim()}>
              {editing ? 'Guardar' : 'Crear'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
