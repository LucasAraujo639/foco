import { Moon, Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { CloseDayInput, Task } from '../types.ts'
import { Button, Modal, inputCls } from './ui.tsx'

interface Props {
  open: boolean
  tasks: Task[]
  today: string
  onClose: () => void
  onConfirm: (input: CloseDayInput) => Promise<void>
}

export function DayClose({ open, tasks, today, onClose, onConfirm }: Props) {
  const done = tasks.filter((t) => t.status === 'done' && t.done_at === today)
  const pending = tasks.filter((t) => t.status === 'today' || t.status === 'doing')
  const [carry, setCarry] = useState<CloseDayInput['carry']>({})
  const [learnings, setLearnings] = useState<string[]>([''])
  const [reflection, setReflection] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setCarry(Object.fromEntries(pending.map((t) => [t.id, 'today' as const])))
    setLearnings([''])
    setReflection('')
  }, [open])

  const submit = async () => {
    setSaving(true)
    try {
      await onConfirm({ carry, learnings: learnings.filter((l) => l.trim()), reflection })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} wide title="🌙 Cerrar el día" subtitle="Cinco minutos para soltar el día y guardar lo que aprendiste.">
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 text-sm font-semibold">✅ Lo que lograste ({done.length})</h3>
          {done.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {done.map((t) => (
                <li key={t.id} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {t.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-400">Hoy no se cerró ninguna tarea, y está bien. Mañana es otro día.</p>
          )}
        </section>

        {pending.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">⏳ Quedó pendiente — ¿qué hacemos?</h3>
            <div className="space-y-1.5">
              {pending.map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl px-3 py-2 ring-1 ring-stone-200 dark:ring-stone-800">
                  <span className="flex-1 truncate text-sm">{t.title}</span>
                  <div className="flex rounded-lg bg-stone-100 p-0.5 text-xs font-medium dark:bg-stone-800">
                    {(['today', 'backlog'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setCarry((c) => ({ ...c, [t.id]: opt }))}
                        className={`rounded-md px-2.5 py-1 transition ${
                          carry[t.id] === opt ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'
                        }`}
                      >
                        {opt === 'today' ? 'Mañana' : 'Al backlog'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="mb-1 text-sm font-semibold">💡 ¿Qué aprendiste hoy?</h3>
          <p className="mb-2 text-xs text-stone-400">Cada aprendizaje se guarda en <code>raw/aprendizajes/</code> y Claude lo integra a tu wiki.</p>
          <div className="space-y-2">
            {learnings.map((l, i) => (
              <div key={i} className="flex gap-2">
                <textarea
                  rows={2}
                  className={`${inputCls} resize-y`}
                  placeholder={i === 0 ? 'Algo nuevo que entendiste, un error del que aprendiste, una idea…' : 'Otro aprendizaje…'}
                  value={l}
                  onChange={(e) => setLearnings((ls) => ls.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {learnings.length > 1 && (
                  <button onClick={() => setLearnings((ls) => ls.filter((_, j) => j !== i))} className="self-start rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800" aria-label="Quitar">
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}
            <Button variant="ghost" onClick={() => setLearnings((ls) => [...ls, ''])} className="!px-2 text-xs">
              <Plus size={14} /> Otro aprendizaje
            </Button>
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">🪞 ¿Cómo te sentiste? ¿Qué harías distinto mañana?</h3>
          <textarea rows={2} className={`${inputCls} resize-y`} placeholder="Opcional" value={reflection} onChange={(e) => setReflection(e.target.value)} />
        </section>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Todavía no
        </Button>
        <Button onClick={submit} disabled={saving}>
          <Moon size={16} /> {saving ? 'Guardando…' : 'Cerrar el día'}
        </Button>
      </div>
    </Modal>
  )
}
