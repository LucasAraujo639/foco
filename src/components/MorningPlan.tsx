import { Check, Plus, Sunrise } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Task } from '../types.ts'
import { Button, Modal, inputCls, priorityStyle } from './ui.tsx'

interface Props {
  open: boolean
  tasks: Task[]
  onQuickAdd: (title: string) => Promise<Task>
  onConfirm: (ids: string[]) => Promise<void>
  onSkip: () => void
}

export function MorningPlan({ open, tasks, onQuickAdd, onConfirm, onSkip }: Props) {
  const candidates = tasks.filter((t) => t.status !== 'done')
  const [selected, setSelected] = useState<string[]>([])
  const [newTitle, setNewTitle] = useState('')

  // Lo que quedó de ayer en "Hoy"/"Haciendo" viene preseleccionado.
  useEffect(() => {
    if (open) setSelected(tasks.filter((t) => t.status === 'today' || t.status === 'doing').map((t) => t.id))
  }, [open])

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    const t = await onQuickAdd(newTitle)
    setNewTitle('')
    setSelected((s) => [...s, t.id])
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buen día' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <Modal
      open={open}
      onClose={onSkip}
      wide
      title={`${greeting} ☀️ ¿Qué vas a hacer hoy?`}
      subtitle="Elegí lo de hoy. Lo demás queda en el backlog, escondido para que no te distraiga."
    >
      <p className="mb-3 text-sm font-medium text-stone-500">
        {selected.length} {selected.length === 1 ? 'tarea elegida' : 'tareas elegidas'}
      </p>

      <div className="max-h-80 space-y-1.5 overflow-y-auto">
        {candidates.map((t) => {
          const on = selected.includes(t.id)
                    return (
            <button
              key={t.id}
              onClick={() => toggle(t.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ring-1 transition ${
                on
                  ? 'bg-accent-50 ring-accent-300 dark:bg-accent-900/40 dark:ring-accent-700'
                  : 'ring-stone-200 hover:bg-stone-50 dark:ring-stone-800 dark:hover:bg-stone-800'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                  on ? 'border-accent-600 bg-accent-600 text-white' : 'border-stone-300 dark:border-stone-600'
                }`}
              >
                {on && <Check size={13} strokeWidth={3} />}
              </span>
              <span className={`h-2 w-2 shrink-0 rounded-full ${priorityStyle[t.priority].dot}`} />
              <span className="flex-1 truncate">{t.title}</span>
              {t.status !== 'backlog' && <span className="text-xs text-stone-400">de ayer</span>}
            </button>
          )
        })}
        {!candidates.length && <p className="py-6 text-center text-sm text-stone-400">No hay tareas todavía. Escribí la primera abajo 👇</p>}
      </div>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <input className={inputCls} placeholder="Agregar otra tarea…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        <Button type="submit" variant="soft" disabled={!newTitle.trim()}>
          <Plus size={16} />
        </Button>
      </form>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onSkip}>
          Ahora no
        </Button>
        <Button onClick={() => onConfirm(selected)} disabled={!selected.length}>
          <Sunrise size={16} /> Empezar el día
        </Button>
      </div>
    </Modal>
  )
}
