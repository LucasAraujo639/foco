import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const config = {
  port: Number(process.env.PORT ?? 4317),
  vaultPath: path.resolve(process.env.FOCO_VAULT ?? path.join(root, 'vault')),
  /** Una sola tarea en "Haciendo": una cosa a la vez. */
  wipLimit: 1,
}

export const dirs = {
  tasks: path.join(config.vaultPath, 'Tareas'),
  days: path.join(config.vaultPath, 'Diario'),
  raw: path.join(config.vaultPath, 'raw', 'aprendizajes'),
  wiki: path.join(config.vaultPath, 'wiki'),
}
