import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Task, TaskTimer as TimerT } from '../types.ts'

export const PRESETS = [15, 30, 45, 60, 90]

export function elapsedSeconds(t: TimerT, now = Date.now()) {
  return t.spent + (t.running_since ? Math.max(0, Math.floor((now - Date.parse(t.running_since)) / 1000)) : 0)
}

export function fmt(sec: number) {
  const s = Math.abs(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Re-renderiza cada segundo mientras el cronómetro corre. */
export function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])
  return now
}

interface Props {
  task: Task
  today: string
  onChange: (t: Task, timer: TimerT | null) => void
}

export function TaskTimer({ task, today, onChange }: Props) {
  const timer = task.timer
  const running = Boolean(timer?.running_since)
  const now = useNow(running)
  const [picking, setPicking] = useState(false)
  const [custom, setCustom] = useState('')

  const start = (estimate: number) => {
    setPicking(false)
    setCustom('')
    onChange(task, { estimate, spent: 0, running_since: new Date().toISOString() })
  }

  // Sin temporizador: botoncito y, si hace falta, presets compactos.
  if (!timer) {
    const blockMin = task.block?.date === today ? task.block.duration : undefined
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1 pl-6">
        {!picking ? (
          <button
            onClick={() => (blockMin ? start(blockMin) : setPicking(true))}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-stone-400 ring-1 ring-stone-200 transition hover:text-accent-600 hover:ring-accent-300 dark:ring-stone-700"
            title={blockMin ? `Cuenta regresiva de ${blockMin} min (duración del bloque)` : 'Poner un temporizador'}
          >
            <Timer size={12} /> {blockMin ? `${blockMin} min` : 'Temporizador'}
          </button>
        ) : (
          <>
            {PRESETS.map((m) => (
              <button
                key={m}
                onClick={() => start(m)}
                className="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-semibold text-accent-600 hover:bg-accent-100 dark:bg-accent-900/40 dark:text-accent-200"
              >
                {m}′
              </button>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (Number(custom) > 0) start(Number(custom))
              }}
            >
              <input
                type="number"
                min={1}
                max={600}
                autoFocus
                placeholder="min"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                className="w-14 rounded-full border border-stone-200 bg-white px-2 py-0.5 text-xs outline-none focus:border-accent-400 dark:border-stone-700 dark:bg-stone-800"
              />
            </form>
            <button onClick={() => setPicking(false)} className="px-1 text-xs text-stone-400 hover:text-stone-600" aria-label="Cancelar">
              ✕
            </button>
          </>
        )}
      </div>
    )
  }

  const elapsed = elapsedSeconds(timer, now)
  const limit = timer.estimate * 60
  const left = limit - elapsed
  const over = left <= 0
  const pct = Math.max(0, Math.min(1, left / limit))
  const color = over
    ? 'text-rose-600 bg-rose-50 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900'
    : pct <= 0.2
      ? 'text-amber-700 bg-amber-50 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
      : 'text-accent-600 bg-accent-50 ring-accent-200 dark:bg-accent-900/40 dark:text-accent-200 dark:ring-accent-900'

  return (
    <div className="mt-2 flex items-center gap-1.5 pl-6">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ${color} ${over && running ? 'animate-pulse' : ''} ${running ? '' : 'opacity-60'}`}
        title={`Estimado: ${timer.estimate} min`}
      >
        <Ring pct={pct} />
        {over ? `+${fmt(-left)}` : fmt(left)}
      </span>
      {running ? (
        <IconBtn title="Pausar" onClick={() => onChange(task, { estimate: timer.estimate, spent: elapsed })}>
          <Pause size={12} />
        </IconBtn>
      ) : (
        <IconBtn title={timer.spent ? 'Seguir' : 'Empezar'} onClick={() => onChange(task, { ...timer, running_since: new Date().toISOString() })}>
          <Play size={12} />
        </IconBtn>
      )}
      {over && (
        <IconBtn title="Darme 10 minutos más" onClick={() => onChange(task, { ...timer, estimate: Math.ceil(elapsed / 60) + 10 })}>
          <span className="text-[11px] font-semibold">+10′</span>
        </IconBtn>
      )}
      <IconBtn title="Quitar temporizador" onClick={() => onChange(task, null)}>
        <RotateCcw size={12} />
      </IconBtn>
    </div>
  )
}

/** Anillo que se va vaciando con el tiempo restante. */
function Ring({ pct }: { pct: number }) {
  const r = 5
  const c = 2 * Math.PI * r
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className="-rotate-90" aria-hidden>
      <circle cx="6" cy="6" r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <circle cx="6" cy="6" r={r} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round" />
    </svg>
  )
}

function IconBtn(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className="rounded-full p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
    />
  )
}
