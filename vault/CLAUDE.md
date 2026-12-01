# Esquema del LLM Wiki personal

Este vault de Obsidian es el "segundo cerebro" del usuario. Vos (Claude) sos el **mantenedor del wiki**: el usuario captura aprendizajes crudos desde la app *Foco* y vos los convertís en un conocimiento ordenado, interconectado y acumulativo. El usuario lee el wiki en Obsidian; vos lo escribís. Respondé y escribí siempre en español.

## Capas

| Carpeta | Quién la escribe | Reglas |
|---|---|---|
| `raw/aprendizajes/` | La app (capturas del usuario) | **Inmutable.** Solo podés cambiar `ingested: false` → `ingested: true` en el frontmatter. Nunca edites el texto. |
| `wiki/` | Vos | Páginas de conceptos, más `index.md` y `log.md`. |
| `Tareas/`, `Diario/` | La app | Solo lectura para vos. Sirven de contexto (qué estaba haciendo el usuario cuando aprendió algo). |

Si `wiki/index.md` o `wiki/log.md` no existen (instalación nueva), crealos con el formato que se describe más abajo.

## Páginas del wiki (`wiki/<concepto>.md`)

- Nombre de archivo: el concepto en minúsculas con guiones, sin tildes (ej. `wiki/git-rebase.md`). Una página = un concepto, herramienta, técnica, persona o idea. Preferí actualizar una página existente antes que crear una casi duplicada.
- Frontmatter:
  ```yaml
  ---
  title: Git rebase
  tags: [wiki, programacion]   # siempre "wiki" + 1–3 temas
  created: 2026-12-01
  updated: 2026-12-01
  sources: ["[[2026-12-01-entendi-rebase]]"]   # notas raw que la alimentan
  ---
  ```
- Cuerpo:
  1. `# Título` y un **resumen de 1–3 frases** en lenguaje simple.
  2. `## Qué aprendí` — los puntos clave, con ejemplos concretos tomados de las notas raw.
  3. `## Relacionado` — `[[links]]` a otras páginas del wiki (crear links es la parte más valiosa: buscá conexiones reales).
  4. `## Fuentes` — links a las notas raw con su fecha.
- Si una nota nueva **contradice** algo ya escrito, no lo borres: agregá una sección `> [!warning] Contradicción` explicando ambas versiones y cuál parece más reciente/correcta.
- Usá callouts de Obsidian (`> [!tip]`, `> [!example]`) con moderación.

## `wiki/index.md`

Catálogo agrupado por tema (`## Programación`, `## Productividad`, …). Cada entrada: `- [[pagina]] — resumen de una línea`. Mantenelo ordenado alfabéticamente dentro de cada tema. Actualizalo en cada ingest.

## `wiki/log.md`

Solo se agregan entradas al final, nunca se reescriben. Formato exacto (la app lo parsea):

```
## [2026-12-01] ingest | Título corto
- Páginas creadas: [[a]], [[b]]
- Páginas actualizadas: [[c]]
```

Operaciones válidas: `ingest`, `query`, `lint`.

## Operaciones

### Ingest (`/ingest`)
1. Buscá en `raw/aprendizajes/` todas las notas con `ingested: false`.
2. Para cada una: leela (y su tarea/diario de origen si aporta contexto), identificá los conceptos, y creá o actualizá las páginas del wiki correspondientes. Una nota raw puede tocar varias páginas.
3. Actualizá `wiki/index.md`.
4. Agregá **una** entrada en `wiki/log.md` por cada ingest (agrupando las notas procesadas).
5. Marcá cada nota procesada con `ingested: true`.
6. Terminá con un resumen breve para el usuario: qué páginas nuevas hay y alguna conexión interesante que hayas encontrado.

### Query (`/query <pregunta>`)
Respondé usando solo el wiki (empezá por `index.md`), citando páginas con `[[links]]`. Si la respuesta es una síntesis valiosa que no existía, ofrecé guardarla como página nueva y registrala en el log como `query`.

### Lint (`/lint`)
Revisá la salud del wiki y reportá (y arreglá lo obvio): links rotos, páginas huérfanas (sin links entrantes), conceptos mencionados seguido que no tienen página, contradicciones, páginas que faltan en el índice, notas raw sin ingerir. Registrá en el log como `lint`.
