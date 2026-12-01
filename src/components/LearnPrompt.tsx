import { Lightbulb } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Task } from '../types.ts'
import { Button, Modal, inputCls } from './ui.tsx'

interface Props {
  task: Task | null
  onClose: () => void
  onSave: (text: string, task: Task) => Promise<void>
}

export function LearnPrompt({ task, onClose, onSave }: Props) {
  const [text, setText] = useState('')
  useEffect(() => setText(''), [task])
  if (!task) return null

  const save = async () => {
    if (text.trim()) await onSave(text, task)
    else onClose()
  }

  return (
    <Modal open onClose={onClose} title={`🎉 ¡Terminaste «${task.title}»!`} subtitle="¿Aprendiste algo en el camino? Una o dos líneas alcanzan. Va directo a tu wiki.">
      <textarea
        autoFocus
        className={`${inputCls} min-h-28 resize-y`}
        placeholder="Ej: Para evitar conflictos en git conviene hacer rebase antes de abrir el PR…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && save()}
      />
      <div className="mt-5 flex items-center justify-between">
        <span className="text-xs text-stone-400">⌘ + Enter para guardar</span>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>
            Nada esta vez
          </Button>
          <Button onClick={save} disabled={!text.trim()}>
            <Lightbulb size={16} /> Guardar aprendizaje
          </Button>
        </div>
      </div>
    </Modal>
  )
}
