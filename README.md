# 🎯 Foco

Un kanban diario para hacer **una cosa a la vez**, con tus datos en Markdown y conectado a un vault de Obsidian donde se arma un **wiki de todo lo que aprendés**.

## El problema que resuelve

Querés hacer todo a la vez. Empezás una tarea, te acordás de otra, saltás a una tercera, y al final del día sentís que estuviste ocupado pero no terminaste nada. Y lo que aprendiste en el camino se te olvida.

| Si te pasa esto… | Foco hace esto |
|---|---|
| Arrancás muchas cosas y no cerrás ninguna | **Haciendo admite una sola tarea.** Para empezar otra, tenés que terminar o sacar la actual. |
| La lista de pendientes te abruma | Planificás **solo el día de hoy** y el backlog se esconde. |
| El día se te va sin estructura | Asignás **bloques de tiempo** en una agenda con la hora actual marcada. |
| No sabés cuánto tardás y te colgás | Un **temporizador** con cuenta regresiva te avisa cuando te pasás. |
| Te aparecen ideas que te interrumpen | Apretás **N**, las anotás en el backlog y seguís en lo tuyo. |
| Los días terminan sin cierre | **Cerrar el día** repasa lo logrado y ordena lo pendiente. |
| Aprendés algo y a la semana lo olvidaste | Cada aprendizaje se guarda y **Claude Code lo organiza en un wiki** enlazado. |

## Requisitos

- [Node.js](https://nodejs.org) **22.12 o superior** (incluye `npm`).
- [Git](https://git-scm.com), para clonar el repositorio.
- Opcional: [Obsidian](https://obsidian.md), para navegar tus notas y el grafo del wiki.
- Opcional: [Claude Code](https://claude.com/claude-code), para convertir tus aprendizajes en el wiki.

El tablero, los bloques, el temporizador y el diario funcionan sin Obsidian ni Claude Code.

## Instalación

```bash
git clone https://github.com/LucasAraujo639/foco.git
cd foco
npm install      # solo la primera vez
npm run dev
```

Abrí **http://localhost:5317**. La API corre en el puerto 4317. Para cerrar la app, `Ctrl + C` en la terminal.

## Cómo usarlo

### 1. Planificá la mañana

La primera vez que abrís la app en el día aparece **¿Qué vas a hacer hoy?** Marcá las tareas (o escribí nuevas) y tocá **Empezar el día**. Lo que elegís va a la columna *Hoy*, sin límite; el resto queda en el backlog. Podés volver a esta pantalla con el botón **Planificar**.

### 2. Organizá el tablero

| Columna | Para qué es |
|---|---|
| **Backlog** | Todo lo que no es para hoy, ordenado por prioridad. Se puede ocultar. |
| **Hoy** | Lo que querés hacer hoy. |
| **Haciendo** | Una sola tarea: la que importa ahora. |
| **Hecho hoy** | Tus logros del día. |

Arrastrá las tarjetas desde el ícono de puntos que tienen a la izquierda. Tocá el título para editar notas y prioridad, o borrar la tarea.

### 3. Asigná bloques de tiempo

Arrastrá una tarea al panel **Bloques del día** (de 7:00 a 23:00) para darle un horario. Con `⋯` cambiás la hora de inicio, la duración o quitás el bloque. La línea roja marca la hora actual y arriba se ve qué tarea toca.

### 4. Hacé una cosa a la vez

Tocá ▶ en una tarea de *Hoy* (o arrastrala a *Haciendo*). Cuando termines, tocá **Listo**.

### 5. Usá el temporizador

- En la tarjeta de *Haciendo*, tocá el botón del temporizador. Si la tarea tiene un bloque hoy, usa esa duración; si no, elegís 15, 30, 45, 60, 90 o los minutos que quieras.
- También podés dejar el tiempo estimado desde el formulario de la tarea, sin ponerle horario. En ese caso lo arrancás con ▶ cuando la tarea está en *Haciendo*.
- Al llegar a cero suena una campanita, y después un recordatorio suave cada 5 minutos mientras sigas pasado. Si estás en otra pestaña y diste permiso, llega además un aviso del sistema.
- El tiempo restante se ve en el título de la pestaña.
- Podés pausar, quitar el temporizador o sumar 10 minutos cuando se te acaba.
- Si sacás la tarea de *Haciendo*, se pausa solo.

La app tiene que estar abierta en el navegador para que suene.

### 6. Anotá lo que aprendiste

Al terminar una tarea, la app pregunta **¿Aprendiste algo en el camino?** Una o dos líneas alcanzan (`⌘`/`Ctrl` + `Enter` para guardar), o elegís **Nada esta vez**.

### 7. Cerrá el día

Con **Cerrar el día** repasás lo logrado, decidís qué pasa con lo pendiente (mañana o backlog) y anotás aprendizajes y una reflexión. El diario guarda prioridades, bloques, tareas hechas y el tiempo que te llevaron, por ejemplo `⏱ 50 min (estimado 45)`.

**Atajo:** la tecla **N** anota una tarea nueva en el backlog sin sacarte de lo que estás haciendo.

## El vault de Obsidian

En Obsidian elegí **Abrir carpeta como bóveda** y seleccioná la carpeta `vault/`.

```
vault/
├── Inicio.md              # punto de entrada
├── CLAUDE.md              # reglas del wiki para Claude
├── Tareas/                # una nota por tarea (la escribe la app)
├── Diario/AAAA-MM-DD.md   # plan, bloques, logros y reflexión del día
├── raw/aprendizajes/      # capturas crudas, pendientes de ingerir
└── wiki/                  # el conocimiento organizado (lo escribe Claude)
    ├── index.md           # se crea con el primer /ingest
    └── log.md             # se crea con el primer /ingest
```

Todo es Markdown: podés editar las tareas desde Obsidian. En el diario, la app regenera el contenido pero **conserva lo que escribas debajo de `## Notas`**, así que anotá ahí.

## El wiki de aprendizajes

Sigue la técnica *LLM Wiki*: vos capturás notas crudas y el modelo las convierte en páginas de conceptos conectadas entre sí.

1. Los aprendizajes se guardan en `vault/raw/aprendizajes/`.
2. El botón **Wiki** de la app muestra cuántos hay pendientes y te copia el comando.
3. Cuando quieras (una vez por día o por semana), ejecutalo:

```bash
cd vault
claude "/ingest"                        # integra los aprendizajes al wiki
claude "/query ¿qué aprendí sobre git?" # pregunta sobre lo que ya sabés
claude "/lint"                          # busca links rotos, páginas huérfanas y contradicciones
```

Claude lee `CLAUDE.md`, crea o actualiza páginas en `wiki/`, mantiene el índice y el log, y marca cada nota como `ingested: true`. El grafo de Obsidian muestra cómo se conecta lo que aprendiste. Podés cambiar las reglas editando `vault/CLAUDE.md`.

## Configuración

| Variable | Por defecto | Qué hace |
|---|---|---|
| `FOCO_VAULT` | `./vault` | Ruta de la carpeta donde se guardan tus datos |
| `PORT` | `4317` | Puerto de la API |

Ejemplo para guardar los datos fuera del repositorio:

```bash
FOCO_VAULT="$HOME/MiVault" npm run dev
```

Si usás otra carpeta, copiá ahí `CLAUDE.md` y `.claude/commands/` para que funcionen los comandos del wiki.

El puerto de la interfaz (5317) se cambia en `vite.config.ts`.

## Privacidad

- No hay cuentas ni base de datos: tus tareas son archivos Markdown en tu computadora.
- La app está pensada para uso personal y local. La API no tiene contraseña y **solo escucha en `127.0.0.1`**; no la expongas a la red.
- El `.gitignore` excluye tus tareas, diario, aprendizajes y wiki del vault incluido en el repo, para que no los subas sin querer.
- La interfaz descarga la tipografía Inter desde Google Fonts.
- Si usás los comandos del wiki, Claude Code envía a Anthropic las notas que necesita leer.

## Desarrollo

Hecho con React, TypeScript, Tailwind CSS, Vite, dnd-kit y Express.

```
src/       # interfaz (React)
server/    # API que lee y escribe los Markdown del vault
vault/     # plantilla del vault de Obsidian
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | API e interfaz con recarga automática |
| `npm run typecheck` | Revisa los tipos |
| `npm run build` | Revisa los tipos y compila la interfaz en `dist/` |

La forma de usar la app es `npm run dev`: la API no sirve los archivos de `dist/`.

## Licencia

[MIT](LICENSE)
