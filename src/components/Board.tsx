import { useDroppable } from '@dnd-kit/core'
import { ChevronsLeft, ChevronsRight, Inbox, Plus, Sparkles, Sun, Target, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Status, Task, TaskTimer as TimerT } from '../types.ts'
import { TaskTimer } from './TaskTimer.tsx'
import { TaskCard } from './TaskCard.tsx'

interface Props {
  tasks: Task[]
  today: string
  wipLimit: number
  backlogOpen: boolean
  setBacklogOpen: (v: boolean) => void
  shakeDoing: boolean
  onOpen: (t: Task) => void
  onNew: (status: Status) => void
  onMove: (t: Task, status: Status) => void
  onTimer: (t: Task, timer: TimerT | null) => void
}

export function Board({ tasks, today, wipLimit, backlogOpen, setBacklogOpen, shakeDoing, onOpen, onNew, onMove, onTimer }: Props) {
  const by = (s: Status) => tasks.filter((t) => t.status === s)
  const backlog = by('backlog').sort((a, b) => rank(a) - rank(b))
  const todayTasks = by('today').sort((a, b) => (a.block?.start ?? '99').localeCompare(b.block?.start ?? '99'))
  const doing = by('doing')
  const done = by('done').filter((t) => t.done_at === today)

  return (
    <div className="flex h-full min-h-0 gap-4">
      {backlogOpen ? (
        <Column
          id="backlog"
          title="Backlog"
          icon={<Inbox size={16} />}
          count={backlog.length}
          className="w-72 shrink-0"
          action={
            <button
              onClick={() => setBacklogOpen(false)}
              className="rounded-lg p-1 text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800"
              title="Ocultar backlog"
            >
              <ChevronsLeft size={16} />
            </button>
          }
          footer={<AddButton onClick={() => onNew('backlog')} label="Anotar algo para después" />}
        >
          {backlog.map((t) => (
            <TaskCard key={t.id} task={t} onOpen={onOpen} />
          ))}
          {!backlog.length && <Empty>Tu mente está despejada ✨</Empty>}
        </Column>
      ) : (
        <CollapsedBacklog count={backlog.length} onOpen={() => setBacklogOpen(true)} />
      )}

      <Column
        id="today"
        title="Hoy"
        icon={<Sun size={16} />}
        count={todayTasks.length}
        hint="Todo lo que querés hacer hoy. Empezá de a una."
        className="min-w-64 flex-1"
        footer={<AddButton onClick={() => onNew('today')} label="Agregar para hoy" />}
      >
        {todayTasks.map((t) => (
          <TaskCard key={t.id} task={t} onOpen={onOpen} onStart={(x) => onMove(x, 'doing')} />
        ))}
        {!todayTasks.length && <Empty>Arrastrá acá lo que vas a hacer hoy</Empty>}
      </Column>

      <Column
        id="doing"
        title="Haciendo"
        icon={<Target size={16} />}
        count={`${doing.length}/${wipLimit}`}
        hint="Una sola cosa. Solo esta importa ahora."
        highlight
        className={`min-w-72 flex-[1.3] ${shakeDoing ? 'animate-shake' : ''}`}
      >
        {doing.map((t) => (
          <TaskCard
            key={t.id}
            task={t}
            big
            onOpen={onOpen}
            onFinish={(x) => onMove(x, 'done')}
            footer={<TaskTimer task={t} today={today} onChange={onTimer} />}
          />
        ))}
        {!doing.length && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-accent-200 p-6 text-center text-sm text-accent-500 dark:border-accent-900">
            <Sparkles size={20} />
            Elegí una tarea de <b>Hoy</b> y empezá.
          </div>
        )}
      </Column>

      <Column id="done" title="Hecho hoy" icon={<Trophy size={16} />} count={done.length} className="w-64 shrink-0">
        {done.map((t) => (
          <TaskCard key={t.id} task={t} onOpen={onOpen} />
        ))}
        {!done.length && <Empty>Tus logros de hoy van a aparecer acá</Empty>}
      </Column>
    </div>
  )
}

const rank = (t: Task) => ({ alta: 0, media: 1, baja: 2 })[t.priority]

function Column({
  id,
  title,
  icon,
  count,
  hint,
  highlight,
  className = '',
  action,
  footer,
  children,
}: {
  id: Status
  title: string
  icon: ReactNode
  count: number | string
  hint?: string
  highlight?: boolean
  className?: string
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${id}` })
  return (
    <section
      ref={setNodeRef}
      className={`flex min-h-0 flex-col rounded-2xl p-3 transition ${
        highlight
          ? 'bg-gradient-to-b from-accent-50 to-white ring-2 ring-accent-200 dark:from-accent-900/30 dark:to-stone-900 dark:ring-accent-900'
          : 'bg-stone-200/50 dark:bg-stone-900/60'
      } ${isOver ? 'ring-2 ring-accent-400' : ''} ${className}`}
    >
      <header className="mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={highlight ? 'text-accent-600' : 'text-stone-500'}>{icon}</span>
          <h2 className={`text-sm font-semibold ${highlight ? 'text-accent-900 dark:text-accent-100' : ''}`}>{title}</h2>
          <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-stone-500 dark:bg-stone-800">{count}</span>
          <div className="ml-auto">{action}</div>
        </div>
        {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-0.5">{children}</div>
      {footer && <div className="mt-2">{footer}</div>}
    </section>
  )
}

function CollapsedBacklog({ count, onOpen }: { count: number; onOpen: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'col:backlog' })
  return (
    <button
      ref={setNodeRef}
      onClick={onOpen}
      className={`flex w-12 shrink-0 flex-col items-center gap-3 rounded-2xl bg-stone-200/50 py-4 text-stone-500 transition hover:bg-stone-200 dark:bg-stone-900/60 dark:hover:bg-stone-800 ${
        isOver ? 'ring-2 ring-accent-400' : ''
      }`}
      title="Mostrar backlog"
    >
      <ChevronsRight size={16} />
      <Inbox size={16} />
      <span className="text-xs font-semibold">{count}</span>
      <span className="text-xs font-medium [writing-mode:vertical-rl]">Backlog · oculto para que te enfoques</span>
    </button>
  )
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-stone-500 transition hover:bg-white/70 hover:text-stone-800 dark:hover:bg-stone-800 dark:hover:text-stone-200"
    >
      <Plus size={16} /> {label}
    </button>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-2 py-6 text-center text-xs text-stone-400">{children}</p>
}
