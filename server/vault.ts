import fs from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import { config, dirs } from './config.ts'
import type { CloseDayInput, Day, Priority, Status, Task, TaskTimer, TimeBlock, WikiStatus } from '../src/types.ts'

// ---------- utilidades ----------

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD local

const STATUSES: Status[] = ['backlog', 'today', 'doing', 'done']
const PRIORITIES: Priority[] = ['alta', 'media', 'baja']

/** js-yaml convierte fechas sin comillas en Date; las normalizamos a texto. */
function asDate(v: unknown): string | undefined {
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  if (typeof v === 'string' && v) return v
  return undefined
}

function slugify(text: string) {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'nota'
  )
}

/** Nombre de archivo legible en Obsidian y sin colisiones. */
async function uniqueName(dir: string, base: string) {
  let name = base
  for (let i = 2; await exists(path.join(dir, `${name}.md`)); i++) name = `${base}-${i}`
  return name
}

async function exists(p: string) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

async function readMd(file: string) {
  const parsed = matter(await fs.readFile(file, 'utf8'), {})
  return { data: { ...parsed.data } as Record<string, unknown>, content: parsed.content }
}

async function writeMd(file: string, data: Record<string, unknown>, content: string) {
  // Quitamos claves undefined: js-yaml no sabe serializarlas.
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined))
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, matter.stringify(content.trimStart(), clean))
}

async function listMd(dir: string) {
  await fs.mkdir(dir, { recursive: true })
  return (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort()
}

// ---------- tareas ----------

function toTask(file: string, data: Record<string, unknown>, content: string): Task {
  const b = data.block as Partial<TimeBlock> | undefined
  return {
    id: String(data.id ?? file),
    file,
    title: String(data.title ?? file),
    status: STATUSES.includes(data.status as Status) ? (data.status as Status) : 'backlog',
    priority: PRIORITIES.includes(data.priority as Priority) ? (data.priority as Priority) : 'media',
    created: asDate(data.created) ?? today(),
    done_at: asDate(data.done_at),
    block:
      b && b.start && b.date ? { date: asDate(b.date)!, start: String(b.start), duration: Number(b.duration ?? 30) } : undefined,
    timer: toTimer(data.timer),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    notes: content.trim(),
  }
}

function toTimer(v: unknown): TaskTimer | undefined {
  if (!v || typeof v !== 'object') return undefined
  const t = v as Record<string, unknown>
  const estimate = Number(t.estimate)
  if (!(estimate > 0)) return undefined
  const since = t.running_since instanceof Date ? t.running_since.toISOString() : t.running_since
  return {
    estimate,
    spent: Math.max(0, Math.round(Number(t.spent) || 0)),
    running_since: typeof since === 'string' && !Number.isNaN(Date.parse(since)) ? since : undefined,
  }
}

/** Segundos totales cronometrados (incluye el tramo en curso). */
export function timerElapsed(t: TaskTimer, now = Date.now()) {
  return t.spent + (t.running_since ? Math.max(0, Math.round((now - Date.parse(t.running_since)) / 1000)) : 0)
}

function pauseTimer(t: TaskTimer): TaskTimer {
  return { estimate: t.estimate, spent: timerElapsed(t) }
}

function taskData(t: Task) {
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    created: t.created,
    done_at: t.done_at,
    block: t.block,
    timer: t.timer ? Object.fromEntries(Object.entries(t.timer).filter(([, v]) => v !== undefined)) : undefined,
    tags: t.tags.length ? t.tags : undefined,
  }
}

export async function listTasks(): Promise<Task[]> {
  const files = await listMd(dirs.tasks)
  const tasks = await Promise.all(
    files.map(async (f) => {
      const { data, content } = await readMd(path.join(dirs.tasks, f))
      return toTask(f.slice(0, -3), data, content)
    }),
  )
  return tasks.sort((a, b) => a.created.localeCompare(b.created))
}

async function findTask(id: string) {
  const task = (await listTasks()).find((t) => t.id === id)
  if (!task) throw new HttpError(404, 'Tarea no encontrada')
  return task
}

const saveTask = (t: Task) => writeMd(path.join(dirs.tasks, `${t.file}.md`), taskData(t), t.notes ? `${t.notes}\n` : '')

export async function createTask(input: Partial<Task>): Promise<Task> {
  const title = input.title?.trim()
  if (!title) throw new HttpError(400, 'La tarea necesita un título')
  const timer = toTimer(input.timer)
  const task: Task = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    file: await uniqueName(dirs.tasks, slugify(title)),
    title,
    status: input.status && STATUSES.includes(input.status) && input.status !== 'doing' ? input.status : 'backlog',
    priority: input.priority && PRIORITIES.includes(input.priority) ? input.priority : 'media',
    created: today(),
    timer: timer && pauseTimer(timer),
    tags: input.tags ?? [],
    notes: input.notes?.trim() ?? '',
  }
  await saveTask(task)
  return task
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task> {
  const all = await listTasks()
  const task = all.find((t) => t.id === id)
  if (!task) throw new HttpError(404, 'Tarea no encontrada')

  if (patch.status && patch.status !== task.status) {
    if (!STATUSES.includes(patch.status)) throw new HttpError(400, 'Estado inválido')
    if (patch.status === 'doing') {
      const doing = all.filter((t) => t.status === 'doing').length
      if (doing >= config.wipLimit)
        throw new HttpError(409, 'Terminá o pausá la tarea actual antes de empezar otra. Una cosa a la vez 🙂')
    }
    task.done_at = patch.status === 'done' ? today() : undefined
    // Si la tarea sale de "Haciendo", el cronómetro se pausa solo.
    if (task.status === 'doing' && task.timer?.running_since) task.timer = pauseTimer(task.timer)
    task.status = patch.status
  }
  if (patch.title !== undefined) task.title = patch.title.trim() || task.title
  if (patch.priority && PRIORITIES.includes(patch.priority)) task.priority = patch.priority
  if (patch.notes !== undefined) task.notes = patch.notes.trim()
  if (patch.tags !== undefined) task.tags = patch.tags
  if ('block' in patch) task.block = patch.block ?? undefined
  if ('timer' in patch) {
    const timer = toTimer(patch.timer)
    // Solo puede correr mientras la tarea está en "Haciendo".
    task.timer = timer && task.status !== 'doing' && timer.running_since ? pauseTimer(timer) : timer
  }

  await saveTask(task)
  return task
}

export async function deleteTask(id: string) {
  const task = await findTask(id)
  await fs.rm(path.join(dirs.tasks, `${task.file}.md`))
}

// ---------- diario ----------

const dayFile = (date: string) => path.join(dirs.days, `${date}.md`)

function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'Fecha inválida')
}

const NOTES_HEADER = '## Notas'

export async function getDay(date: string): Promise<Day> {
  checkDate(date)
  const file = dayFile(date)
  if (!(await exists(file))) return { date, planned: false, closed: false, priorities: [], learnings: [] }
  const { data } = await readMd(file)
  return {
    date,
    planned: Boolean(data.planned),
    closed: Boolean(data.closed),
    priorities: Array.isArray(data.priorities) ? data.priorities.map(String) : [],
    learnings: Array.isArray(data.learnings) ? data.learnings.map((l) => String(l).replace(/^\[\[|\]\]$/g, '')) : [],
  }
}

/** Conserva lo que el usuario escribió a mano debajo de "## Notas". */
async function userNotes(date: string) {
  const file = dayFile(date)
  if (!(await exists(file))) return ''
  const { content } = await readMd(file)
  const i = content.indexOf(NOTES_HEADER)
  return i === -1 ? '' : content.slice(i + NOTES_HEADER.length).trim()
}

async function saveDay(day: Day, extra: { reflection?: string } = {}) {
  const tasks = await listTasks()
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const link = (t: Task) => `[[Tareas/${t.file}|${t.title}]]`

  const prios = day.priorities.map((id) => byId.get(id)).filter(Boolean) as Task[]
  const blocks = tasks
    .filter((t) => t.block?.date === day.date)
    .sort((a, b) => a.block!.start.localeCompare(b.block!.start))
  const done = tasks.filter((t) => t.done_at === day.date)

  const lines = [`# ${formatLongDate(day.date)}`, '', '## 🎯 Prioridades']
  lines.push(...(prios.length ? prios.map((t) => `- [${t.status === 'done' ? 'x' : ' '}] ${link(t)}`) : ['_Sin plan todavía_']))
  lines.push('', '## 🕒 Bloques')
  lines.push(...(blocks.length ? blocks.map((t) => `- ${t.block!.start} (${t.block!.duration} min) — ${link(t)}`) : ['_Sin bloques_']))
  if (day.closed) {
    lines.push('', '## ✅ Hecho')
    lines.push(...(done.length ? done.map((t) => `- ${link(t)}${timeNote(t)}`) : ['_Nada marcado como hecho_']))
    lines.push('', '## 💡 Aprendizajes')
    lines.push(...(day.learnings.length ? day.learnings.map((l) => `- [[raw/aprendizajes/${l}]]`) : ['_Ninguno registrado_']))
    if (extra.reflection) lines.push('', '## 🪞 Reflexión', extra.reflection.trim())
  }
  const notes = await userNotes(day.date)
  lines.push('', NOTES_HEADER, notes, '')

  await writeMd(
    dayFile(day.date),
    {
      date: day.date,
      planned: day.planned,
      closed: day.closed,
      priorities: day.priorities,
      learnings: day.learnings.length ? day.learnings.map((l) => `[[${l}]]`) : undefined,
      tags: ['diario'],
    },
    lines.join('\n'),
  )
}

export async function updateDay(date: string, patch: Partial<Day>): Promise<Day> {
  const day = await getDay(date)
  if (patch.priorities) day.priorities = patch.priorities
  if (patch.planned !== undefined) day.planned = patch.planned
  await saveDay(day)
  return day
}

export async function closeDay(date: string, input: CloseDayInput): Promise<Day> {
  const day = await getDay(date)
  for (const text of input.learnings.map((l) => l.trim()).filter(Boolean)) {
    day.learnings.push(await createLearning({ text, date }))
  }
  // Primero se escribe el diario (con los bloques del día) y después se ordena lo pendiente.
  day.closed = true
  await saveDay(day, { reflection: input.reflection })
  // Lo que quedó pendiente vuelve al backlog o se queda para mañana; los bloques se limpian.
  for (const t of await listTasks()) {
    if (t.status === 'today' || t.status === 'doing') {
      await updateTask(t.id, { status: input.carry[t.id] === 'backlog' ? 'backlog' : 'today', block: undefined })
    }
  }
  return day
}

function timeNote(t: Task) {
  if (!t.timer) return ''
  const min = Math.round(timerElapsed(t.timer) / 60)
  const over = min > t.timer.estimate ? ' ⚠️' : ''
  return ` — ⏱ ${min} min (estimado ${t.timer.estimate})${over}`
}

function formatLongDate(date: string) {
  const s = new Date(`${date}T12:00:00`).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ---------- aprendizajes (capa raw del LLM Wiki) ----------

export async function createLearning(input: { text: string; taskId?: string; date?: string }): Promise<string> {
  const text = input.text?.trim()
  if (!text) throw new HttpError(400, 'El aprendizaje está vacío')
  const date = input.date ?? today()
  const task = input.taskId ? await findTask(input.taskId) : undefined
  const firstLine = text.split('\n')[0]
  const name = await uniqueName(dirs.raw, `${date}-${slugify(firstLine).slice(0, 40)}`)

  const rest = text.split('\n').slice(1).join('\n').trim()
  const body = rest ? `# ${firstLine}\n\n${rest}\n` : `${text}\n`
  await writeMd(
    path.join(dirs.raw, `${name}.md`),
    {
      date,
      source: task ? `[[Tareas/${task.file}|${task.title}]]` : 'cierre del día',
      ingested: false,
      tags: ['aprendizaje'],
    },
    body,
  )

  // Vinculamos el aprendizaje al diario del día (si viene de una tarea).
  if (task) {
    const day = await getDay(date)
    day.learnings.push(name)
    await saveDay(day)
  }
  return name
}

export async function wikiStatus(): Promise<WikiStatus> {
  const raw = await listMd(dirs.raw)
  const pendingNotes: WikiStatus['pendingNotes'] = []
  for (const f of raw) {
    const { data, content } = await readMd(path.join(dirs.raw, f))
    if (!data.ingested) {
      const preview = content.trim().split('\n')[0].replace(/^#\s*/, '').slice(0, 120)
      pendingNotes.push({ file: f.slice(0, -3), date: asDate(data.date) ?? '', preview })
    }
  }
  const wikiFiles = (await listMd(dirs.wiki)).filter((f) => f !== 'index.md' && f !== 'log.md')
  let recentLog: string[] = []
  try {
    const log = await fs.readFile(path.join(dirs.wiki, 'log.md'), 'utf8')
    recentLog = log
      .split('\n')
      .filter((l) => l.startsWith('## ['))
      .map((l) => l.slice(3))
      .slice(-5)
      .reverse()
  } catch {
    /* sin log todavía */
  }
  return { pending: pendingNotes.length, pendingNotes, wikiPages: wikiFiles.length, recentLog }
}
