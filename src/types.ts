export type Status = 'backlog' | 'today' | 'doing' | 'done'
export type Priority = 'alta' | 'media' | 'baja'

export interface TimeBlock {
  date: string // YYYY-MM-DD
  start: string // HH:MM
  duration: number // minutos
}

export interface TaskTimer {
  estimate: number // minutos (límite)
  spent: number // segundos acumulados de tramos anteriores
  running_since?: string // ISO; ausente si está en pausa
}

export interface Task {
  id: string
  file: string // nombre de la nota en Obsidian, sin .md
  title: string
  status: Status
  priority: Priority
  created: string
  done_at?: string
  block?: TimeBlock
  timer?: TaskTimer
  tags: string[]
  notes: string
}

export interface Day {
  date: string
  planned: boolean
  closed: boolean
  priorities: string[]
  learnings: string[] // nombres de notas raw vinculadas
}

export interface WikiStatus {
  pending: number
  pendingNotes: { file: string; date: string; preview: string }[]
  wikiPages: number
  recentLog: string[]
}

export interface AppConfig {
  wipLimit: number
  vaultPath: string
}

export interface CloseDayInput {
  learnings: string[]
  reflection: string
  carry: Record<string, 'today' | 'backlog'> // qué hacer con lo pendiente
}
