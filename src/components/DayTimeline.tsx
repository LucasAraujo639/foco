import { useDraggable, useDroppable } from '@dnd-kit/core'
import { CalendarClock, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Task } from '../types.ts'
import { priorityStyle } from './ui.tsx'

const START_H = 7
const END_H = 23
const SLOT_PX = 28 // 30 minutos
const SLOTS = Array.from({ length: (END_H - START_H) * 2 }, (_, i) => {
  const h = START_H + Math.floor(i / 2)
  return `${String(h).padStart(2, '0')}:${i % 2 ? '30' : '00'}`
})

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const offset = (min: number) => ((min - START_H * 60) / 30) * SLOT_PX

interface Props {
  tasks: Task[]
  today: string
  onChangeBlock: (t: Task, change: { start?: string; duration?: number } | null) => void
  onOpen: (t: Task) => void
}

export function DayTimeline({ tasks, today, onChangeBlock, onOpen }: Props) {
  const [now, setNow] = useState(() => new Date())
  const scroller = useRef<HTMLDivElement>(null)
  const nowMin = now.getHours() * 60 + now.getMinutes()

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    scroller.current?.scrollTo({ top: Math.max(0, offset(nowMin) - 120), behavior: 'smooth' })
    // Solo al montar: después el usuario scrollea libremente.
  }, [])

  const blocks = tasks.filter((t) => t.block?.date === today && t.status !== 'backlog')
  const current = blocks.find((t) => {
    const s = toMin(t.block!.start)
    return nowMin >= s && nowMin < s + t.block!.duration
  })

  return (
    <aside className="flex min-h-0 w-72 shrink-0 flex-col rounded-2xl bg-white p-3 ring-1 ring-stone-200/80 dark:bg-stone-900 dark:ring-stone-800">
      <header className="mb-2 px-1">
        <div className="flex items-center gap-2">
          <CalendarClock size={16} className="text-stone-500" />
          <h2 className="text-sm font-semibold">Bloques del día</h2>
        </div>
        <p className="mt-1 text-xs text-stone-400">
          {current ? (
            <>
              Ahora toca: <b className="text-accent-600">{current.title}</b>
            </>
          ) : (
            'Arrastrá una tarea a un horario'
          )}
        </p>
      </header>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="relative" style={{ height: SLOTS.length * SLOT_PX }}>
          {SLOTS.map((s) => (
            <Slot key={s} time={s} past={toMin(s) + 30 <= nowMin} />
          ))}

          {nowMin >= START_H * 60 && nowMin < END_H * 60 && (
            <div className="pointer-events-none absolute right-0 left-10 z-20 flex items-center" style={{ top: offset(nowMin) }}>
              <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
              <span className="h-0.5 flex-1 bg-rose-500" />
            </div>
          )}

          {blocks.map((t) => (
            <Block key={t.id} task={t} active={t === current} onChangeBlock={onChangeBlock} onOpen={onOpen} />
          ))}
        </div>
      </div>
    </aside>
  )
}

function Slot({ time, past }: { time: string; past: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${time}` })
  const full = time.endsWith(':00')
  return (
    <div ref={setNodeRef} className="flex" style={{ height: SLOT_PX }}>
      <span className={`w-10 shrink-0 -translate-y-2 text-[11px] tabular-nums ${past ? 'text-stone-300 dark:text-stone-700' : 'text-stone-400'}`}>
        {full ? time : ''}
      </span>
      <div
        className={`flex-1 border-t transition ${full ? 'border-stone-200 dark:border-stone-800' : 'border-dashed border-stone-100 dark:border-stone-800/50'} ${
          isOver ? 'rounded-md bg-accent-100 dark:bg-accent-900/40' : ''
        } ${past ? 'bg-stone-50/60 dark:bg-stone-950/40' : ''}`}
      />
    </div>
  )
}

const DURATIONS = [30, 60, 90, 120]
const MENU_W = 248

function Block({
  task,
  active,
  onChangeBlock,
  onOpen,
}: {
  task: Task
  active: boolean
  onChangeBlock: Props['onChangeBlock']
  onOpen: Props['onOpen']
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `block:${task.id}`, data: { task } })
  const [menu, setMenu] = useState<{ top: number; left: number } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const b = task.block!
  const height = Math.max(SLOT_PX, (b.duration / 30) * SLOT_PX) - 3
  const done = task.status === 'done'

  const toggleMenu = () => {
    if (menu) return setMenu(null)
    const r = trigger.current!.getBoundingClientRect()
    // Se abre debajo del ⋯; si no entra en pantalla, arriba.
    const top = r.bottom + 6 + 170 > window.innerHeight ? r.top - 6 - 170 : r.bottom + 6
    setMenu({ top, left: Math.max(8, r.right - MENU_W) })
  }

  return (
    <div
      ref={setNodeRef}
      className={`absolute right-1 left-11 z-10 rounded-lg border-l-4 px-2 py-1 text-xs shadow-sm transition ${
        done
          ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
          : active
            ? 'border-accent-500 bg-accent-100 text-accent-900 ring-2 ring-accent-400/40 dark:bg-accent-900/60 dark:text-accent-100'
            : 'border-accent-400 bg-accent-50 text-accent-900 dark:bg-accent-900/30 dark:text-accent-100'
      } ${isDragging ? 'opacity-40' : ''}`}
      style={{ top: offset(toMin(b.start)) + 1, height }}
    >
      <div className="flex h-full items-start gap-1">
        <div {...listeners} {...attributes} className="min-w-0 flex-1 cursor-grab touch-none active:cursor-grabbing" onDoubleClick={() => onOpen(task)}>
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${priorityStyle[task.priority].dot}`} />
            <span className={`truncate font-semibold ${done ? 'line-through' : ''}`}>{task.title}</span>
          </div>
          {height > 40 && (
            <span className="opacity-70">
              {b.start} · {b.duration} min
            </span>
          )}
        </div>
        <button ref={trigger} onClick={toggleMenu} className="rounded px-1 font-bold opacity-50 hover:opacity-100" aria-label="Opciones del bloque">
          ⋯
        </button>
      </div>
      {menu && <BlockMenu task={task} pos={menu} trigger={trigger} onClose={() => setMenu(null)} onChangeBlock={onChangeBlock} />}
    </div>
  )
}

/** Menú flotante (portal) para que no lo corte el scroll ni se cierre al mover el mouse. */
function BlockMenu({
  task,
  pos,
  trigger,
  onClose,
  onChangeBlock,
}: {
  task: Task
  pos: { top: number; left: number }
  trigger: React.RefObject<HTMLButtonElement | null>
  onClose: () => void
  onChangeBlock: Props['onChangeBlock']
}) {
  const b = task.block!
  const [start, setStart] = useState(b.start)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!ref.current?.contains(t) && !trigger.current?.contains(t)) onClose()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, trigger])

  const validStart = /^\d{2}:\d{2}$/.test(start) && toMin(start) >= START_H * 60 && toMin(start) < END_H * 60
  const saveStart = () => {
    if (validStart && start !== b.start) onChangeBlock(task, { start })
    onClose()
  }

  return createPortal(
    <div
      ref={ref}
      style={{ top: pos.top, left: pos.left, width: MENU_W }}
      className="animate-pop-in fixed z-[70] space-y-3 rounded-2xl bg-white p-3 text-stone-700 shadow-2xl ring-1 ring-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:ring-stone-700"
    >
      <p className="truncate text-xs font-semibold">{task.title}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          saveStart()
        }}
        className="flex items-center gap-2"
      >
        <label className="text-xs text-stone-500">Empieza</label>
        <input
          type="time"
          autoFocus
          step={300}
          min={`${String(START_H).padStart(2, '0')}:00`}
          max={`${END_H - 1}:55`}
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-sm tabular-nums outline-none focus:border-accent-400 dark:border-stone-600 dark:bg-stone-900"
        />
        <button type="submit" disabled={!validStart} className="rounded-lg bg-accent-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-accent-500 disabled:opacity-40">
          OK
        </button>
      </form>
      <div>
        <p className="mb-1.5 text-xs text-stone-500">Duración</p>
        <div className="flex gap-1">
          {DURATIONS.map((d) => (
            <button
              key={d}
              onClick={() => {
                onChangeBlock(task, { duration: d, ...(validStart ? { start } : {}) })
                onClose()
              }}
              className={`flex-1 rounded-lg py-1 text-xs font-medium ${
                d === b.duration ? 'bg-accent-600 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-700 dark:text-stone-300 dark:hover:bg-stone-600'
              }`}
            >
              {d < 60 ? `${d}m` : `${d / 60}h`}
            </button>
          ))}
        </div>
      </div>
      <button
        onClick={() => {
          onChangeBlock(task, null)
          onClose()
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
      >
        <Trash2 size={13} /> Quitar del horario
      </button>
    </div>,
    document.body,
  )
}
