import express, { type NextFunction, type Request, type Response } from 'express'
import { config } from './config.ts'
import {
  HttpError,
  closeDay,
  createLearning,
  createTask,
  deleteTask,
  getDay,
  listTasks,
  updateDay,
  updateTask,
  wikiStatus,
} from './vault.ts'

const app = express()
app.use(express.json())

type Handler = (req: Request, res: Response) => Promise<unknown>
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) =>
  fn(req, res).then((body) => (body === undefined ? res.status(204).end() : res.json(body)), next)

const param = (req: Request, name: string) => String(req.params[name])

app.get('/api/config', h(async () => ({ wipLimit: config.wipLimit, vaultPath: config.vaultPath })))

app.get('/api/tasks', h(() => listTasks()))
app.post('/api/tasks', h((req) => createTask(req.body)))
app.patch('/api/tasks/:id', h((req) => updateTask(param(req, 'id'), req.body)))
app.delete('/api/tasks/:id', h(async (req) => void (await deleteTask(param(req, 'id')))))

app.get('/api/day/:date', h((req) => getDay(param(req, 'date'))))
app.put('/api/day/:date', h((req) => updateDay(param(req, 'date'), req.body)))
app.post('/api/day/:date/close', h((req) => closeDay(param(req, 'date'), req.body)))

app.post('/api/learnings', h(async (req) => ({ file: await createLearning(req.body) })))
app.get('/api/wiki/status', h(() => wikiStatus()))

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Error inesperado del servidor' })
})

// Solo escucha en esta computadora: la API no tiene autenticación.
app.listen(config.port, '127.0.0.1', () => {
  console.log(`🎯 Foco API en http://localhost:${config.port}`)
  console.log(`📁 Vault: ${config.vaultPath}`)
})
