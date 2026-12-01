import type { AppConfig, CloseDayInput, Day, Task, WikiStatus } from './types.ts'

async function req<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${url}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? `Error ${res.status}`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  config: () => req<AppConfig>('GET', '/config'),
  tasks: () => req<Task[]>('GET', '/tasks'),
  createTask: (t: Partial<Task>) => req<Task>('POST', '/tasks', t),
  updateTask: (id: string, patch: Partial<Task> | Record<string, unknown>) => req<Task>('PATCH', `/tasks/${id}`, patch),
  deleteTask: (id: string) => req<void>('DELETE', `/tasks/${id}`),
  day: (date: string) => req<Day>('GET', `/day/${date}`),
  updateDay: (date: string, patch: Partial<Day>) => req<Day>('PUT', `/day/${date}`, patch),
  closeDay: (date: string, input: CloseDayInput) => req<Day>('POST', `/day/${date}/close`, input),
  addLearning: (text: string, taskId?: string) => req<{ file: string }>('POST', '/learnings', { text, taskId }),
  wiki: () => req<WikiStatus>('GET', '/wiki/status'),
}

export const todayStr = () => new Date().toLocaleDateString('sv-SE')
