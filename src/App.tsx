import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import { CheckCircle2, Moon, Plus, Sunrise } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, todayStr } from './api.ts'
import { Board } from './components/Board.tsx'
import { DayClose } from './components/DayClose.tsx'
import { DayTimeline } from './components/DayTimeline.tsx'
import { LearnPrompt } from './components/LearnPrompt.tsx'
import { MorningPlan } from './components/MorningPlan.tsx'
import { TaskCard } from './components/TaskCard.tsx'
import { TaskModal, type TaskDraft, type TaskForm } from './components/TaskModal.tsx'
import { Button, Toast } from './components/ui.tsx'
import { WikiStatus } from './components/WikiStatus.tsx'
import { elapsedSeconds, fmt, useNow } from './components/TaskTimer.tsx'
import { chime, unlockAudio } from './sound.ts'
import type { AppConfig, CloseDayInput, Day, Status, Task, TaskTimer, WikiStatus as WikiStatusT } from './types.ts'

const isActive = (t: Task) => t.status === 'today' || t.status === 'doing'

export default function App() {
  const [config, setConfig] = useState<AppConfig>({ wipLimit: 1, vaultPath: '' })
  const [today, setToday] = useState(todayStr)
  const [tasks, setTasks] = useState<Task[]>([])
  const [day, setDay] = useState<Day | null>(null)
  const [wiki, setWiki] = useState<WikiStatusT | null>(null)

  const [backlogOpen, setBacklogOpen] = useState(true)
  const [morningSkipped, setMorningSkipped] = useState(false)
  const [morningForced, setMorningForced] = useState(false)
  const [draft, setDraft] = useState<TaskDraft | null>(null)
  const [learnTask, setLearnTask] = useState<Task | null>(null)
  const [closeOpen, setCloseOpen] = useState(false)
  const [dragging, setDragging] = useState<Task | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [shakeDoing, setShakeDoing] = useState(false)
  const toastTimer = useRef<number>(undefined)

  const notify = useCallback((msg: string) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  const refresh = useCallback(async () => {
    const date = todayStr()
    setToday(date)
    const [t, d, w] = await Promise.all([api.tasks(), api.day(date), api.wiki()])
    setTasks(t)
    setDay(d)
    setWiki(w)
    // Con el día planificado y tareas activas, el backlog se esconde para no distraer.
    setBacklogOpen(!(d.planned && t.some(isActive)))
  }, [])

  useEffect(() => {
    api.config().then(setConfig)
    refresh().catch((e) => notify(`No pude conectar con el servidor: ${e.message}`))
    const onFocus = () => refresh().catch(() => {})
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh, notify])

  // Atajo: "n" para anotar una tarea nueva.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !['INPUT', 'TEXTAREA'].includes(el.tagName) && !draft) {
        e.preventDefault()
        setDraft({ status: 'backlog' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [draft])

  const replaceTask = (t: Task) => setTasks((ts) => ts.map((x) => (x.id === t.id ? t : x)))

  const updateDay = async (patch: Partial<Day>) => setDay(await api.updateDay(today, patch))

  /** Mueve una tarea respetando las reglas de foco. Devuelve false si se bloqueó. */
  const moveTask = async (task: Task, status: Status, extra: Partial<Task> | Record<string, unknown> = {}): Promise<boolean> => {
    if (task.status === status && !Object.keys(extra).length) return true
    const doing = tasks.filter((t) => t.status === 'doing').length

    if (status === 'doing' && task.status !== 'doing' && doing >= config.wipLimit) {
      setShakeDoing(true)
      setTimeout(() => setShakeDoing(false), 400)
      notify('Terminá o pausá la tarea actual antes de empezar otra. Una cosa a la vez 🙂')
      return false
    }

    const patch = { status, ...extra, ...(status === 'backlog' ? { block: null } : {}) }
    const prev = tasks
    replaceTask({ ...task, status, done_at: status === 'done' ? today : undefined })
    try {
      const saved = await api.updateTask(task.id, patch)
      replaceTask(saved)
      if (day) {
        if ((status === 'today' || status === 'doing') && !day.priorities.includes(task.id)) {
          await updateDay({ priorities: [...day.priorities, task.id], planned: true })
        } else if (status === 'backlog' && day.priorities.includes(task.id)) {
          await updateDay({ priorities: day.priorities.filter((id) => id !== task.id) })
        }
      }
      if (status === 'done' && task.status !== 'done') setLearnTask(saved)
      return true
    } catch (e) {
      setTasks(prev)
      notify((e as Error).message)
      return false
    }
  }

  const onDragStart = (e: DragStartEvent) => setDragging((e.active.data.current?.task as Task) ?? null)

  const onDragEnd = async (e: DragEndEvent) => {
    setDragging(null)
    const task = e.active.data.current?.task as Task | undefined
    const over = e.over?.id ? String(e.over.id) : null
    if (!task || !over) return

    if (over.startsWith('col:')) {
      await moveTask(task, over.slice(4) as Status)
    } else if (over.startsWith('slot:')) {
      const block = { date: today, start: over.slice(5), duration: task.block?.duration ?? 30 }
      const status = isActive(task) ? task.status : 'today'
      await moveTask(task, status, { block })
    }
  }

  const updateTimer = async (task: Task, timer: TaskTimer | null) => {
    if (timer?.running_since) {
      // El clic del usuario habilita el audio; y pedimos permiso para avisos del sistema.
      unlockAudio()
      if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
    }
    replaceTask({ ...task, timer: timer ?? undefined })
    try {
      replaceTask(await api.updateTask(task.id, { timer }))
    } catch (e) {
      replaceTask(task)
      notify((e as Error).message)
    }
  }

  const changeBlock = async (task: Task, change: { start?: string; duration?: number } | null) => {
    try {
      replaceTask(await api.updateTask(task.id, { block: change && task.block ? { ...task.block, ...change } : null }))
    } catch (e) {
      notify((e as Error).message)
    }
  }

  const saveTask = async ({ start, duration, estimate, ...fields }: TaskForm, d: TaskDraft) => {
    const block = start ? { date: today, start, duration } : null
    // El temporizador solo se toca si cambió, conservando el tiempo ya cronometrado.
    const prevTimer = d.task?.timer
    const timer = estimate ? { spent: 0, ...prevTimer, estimate } : null
    const data = estimate === (prevTimer?.estimate ?? null) ? fields : { ...fields, timer }
    try {
      const task = d.task ? await api.updateTask(d.task.id, data) : await api.createTask({ ...fields, timer: timer ?? undefined, status: 'backlog' })
      if (!d.task) setTasks((ts) => [...ts, task])
      else replaceTask(task)
      const hadBlock = d.task?.block?.date === today
      if (block || hadBlock) {
        // Con horario asignado, la tarea pasa a "Hoy" (si estaba en el backlog).
        const status = block && task.status === 'backlog' ? 'today' : task.status
        await moveTask(task, status, { block })
      } else if (d.status === 'today' && !d.task) {
        await moveTask(task, 'today')
      }
      setDraft(null)
    } catch (e) {
      notify((e as Error).message)
    }
  }

  const deleteTask = async (t: Task) => {
    await api.deleteTask(t.id)
    setTasks((ts) => ts.filter((x) => x.id !== t.id))
    setDraft(null)
  }

  const quickAdd = async (title: string) => {
    const t = await api.createTask({ title })
    setTasks((ts) => [...ts, t])
    return t
  }

  const confirmPlan = async (ids: string[]) => {
    const updated = await Promise.all(
      tasks.map((t) => {
        const want = ids.includes(t.id)
        if (want && !isActive(t)) return api.updateTask(t.id, { status: 'today' })
        if (!want && isActive(t)) return api.updateTask(t.id, { status: 'backlog', block: null })
        return t
      }),
    )
    setTasks(updated)
    await updateDay({ priorities: ids, planned: true })
    setMorningForced(false)
    setBacklogOpen(false)
    notify('¡Listo! Ahora elegí una y arrastrala a Haciendo 💪')
  }

  const saveLearning = async (text: string, task: Task) => {
    await api.addLearning(text, task.id)
    setLearnTask(null)
    setWiki(await api.wiki())
    notify('💡 Aprendizaje guardado. Va a entrar al wiki en el próximo /ingest.')
  }

  const closeDay = async (input: CloseDayInput) => {
    try {
      await api.closeDay(today, input)
      setCloseOpen(false)
      await refresh()
      notify('Día cerrado. ¡Buen trabajo, ahora a descansar! 🌙')
    } catch (e) {
      notify((e as Error).message)
    }
  }

  useTimerAlarm(tasks.find((t) => t.status === 'doing'))

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const prios = day?.priorities.map((id) => tasks.find((t) => t.id === id)).filter(Boolean) as Task[] | undefined
  const doneCount = prios?.filter((t) => t.status === 'done').length ?? 0
  const totalPrios = prios?.length ?? 0
  const evening = new Date().getHours() >= 20
  const morningOpen = Boolean(day && ((!day.planned && !day.closed && !morningSkipped) || morningForced))

  const longDate = new Date(`${today}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className="flex h-screen flex-col gap-4 p-4 lg:p-6">
        <header className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-600 text-xl shadow-md shadow-accent-500/30">🎯</div>
            <div>
              <h1 className="text-lg leading-tight font-bold text-stone-900 dark:text-stone-50">Foco</h1>
              <p className="text-sm text-stone-500 first-letter:uppercase">{longDate}</p>
            </div>
          </div>

          {totalPrios > 0 && (
            <div className="ml-2 flex items-center gap-3 rounded-2xl bg-white px-4 py-2 ring-1 ring-stone-200/80 dark:bg-stone-900 dark:ring-stone-800">
              <div className="flex gap-1">
                {prios!.map((t) => (
                  <span
                    key={t.id}
                    title={t.title}
                    className={`h-2.5 w-6 rounded-full transition ${t.status === 'done' ? 'bg-emerald-400' : t.status === 'doing' ? 'bg-accent-400' : 'bg-stone-200 dark:bg-stone-700'}`}
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-stone-600 dark:text-stone-300">
                {doneCount === totalPrios ? '¡Día cumplido! 🎉' : `${doneCount} de ${totalPrios} tareas de hoy`}
              </span>
            </div>
          )}

          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" onClick={() => setDraft({ status: 'backlog' })} title="Atajo: N">
              <Plus size={16} /> Anotar
            </Button>
            <Button variant="ghost" onClick={() => setMorningForced(true)}>
              <Sunrise size={16} /> Planificar
            </Button>
            <WikiStatus status={wiki} vaultPath={config.vaultPath} />
            {day?.closed ? (
              <span className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 size={16} /> Día cerrado
              </span>
            ) : (
              <Button onClick={() => setCloseOpen(true)} className={`ml-2 ${evening ? 'animate-pulse' : ''}`}>
                <Moon size={16} /> Cerrar el día
              </Button>
            )}
          </div>
        </header>

        <main className="flex min-h-0 flex-1 gap-4 overflow-x-auto">
          <div className="min-w-0 flex-1">
            <Board
              tasks={tasks}
              today={today}
              wipLimit={config.wipLimit}
              backlogOpen={backlogOpen}
              setBacklogOpen={setBacklogOpen}
              shakeDoing={shakeDoing}
              onOpen={(t) => setDraft({ task: t, status: t.status })}
              onNew={(status) => setDraft({ status })}
              onMove={moveTask}
              onTimer={updateTimer}
            />
          </div>
          <DayTimeline tasks={tasks} today={today} onChangeBlock={changeBlock} onOpen={(t) => setDraft({ task: t, status: t.status })} />
        </main>
      </div>

      <DragOverlay dropAnimation={null}>{dragging && <TaskCard task={dragging} overlay />}</DragOverlay>

      <MorningPlan
        open={morningOpen}
        tasks={tasks}
        onQuickAdd={quickAdd}
        onConfirm={confirmPlan}
        onSkip={() => {
          setMorningSkipped(true)
          setMorningForced(false)
        }}
      />
      <TaskModal draft={draft} today={today} onClose={() => setDraft(null)} onSave={saveTask} onDelete={deleteTask} />
      <LearnPrompt task={learnTask} onClose={() => setLearnTask(null)} onSave={saveLearning} />
      <DayClose open={closeOpen} tasks={tasks} today={today} onClose={() => setCloseOpen(false)} onConfirm={closeDay} />
      <Toast message={toast} />
    </DndContext>
  )
}

const REMINDER_EVERY = 5 * 60 // segundos

/** Suena al llegar al límite y cada 5 min de más; también actualiza el título de la pestaña. */
function useTimerAlarm(task: Task | undefined) {
  const timer = task?.timer
  const running = Boolean(timer?.running_since)
  const now = useNow(running)
  const lastStage = useRef<{ key: string; stage: number } | null>(null)

  const elapsed = timer ? elapsedSeconds(timer, now) : 0
  const limit = timer ? timer.estimate * 60 : 0
  // -1 = dentro del tiempo; 0 = recién pasado; 1, 2… = recordatorios cada 5 min.
  const stage = timer && elapsed >= limit ? Math.floor((elapsed - limit) / REMINDER_EVERY) : -1
  const key = task && timer ? `${task.id}:${timer.estimate}` : ''

  useEffect(() => {
    if (!task || !timer || !running) return
    const prev = lastStage.current
    lastStage.current = { key, stage }
    // Primera lectura (p. ej. al recargar la página): no suena de golpe, espera al próximo cambio.
    if (!prev || prev.key !== key || stage <= prev.stage) return
    const first = stage === 0
    chime(first ? 'strong' : 'soft')
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(first ? '⏰ Se terminó el tiempo' : '⏰ Seguís pasado de tiempo', {
        body: first ? `«${task.title}» llegó a ${timer.estimate} min.` : `«${task.title}»: +${fmt(elapsed - limit)} de más.`,
        tag: 'foco-timer',
      })
    }
  }, [stage, key, running, task, timer, elapsed, limit])

  useEffect(() => {
    if (!task || !timer) {
      document.title = 'Foco'
      return
    }
    const over = elapsed > limit
    document.title = `${over ? '⚠️ +' + fmt(elapsed - limit) : '⏱ ' + fmt(limit - elapsed)}${running ? '' : ' (pausa)'} · ${task.title}`
  }, [task, timer, elapsed, limit, running])
}
