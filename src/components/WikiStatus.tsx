import { BookOpen, Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { WikiStatus as Status } from '../types.ts'

export function WikiStatus({ status, vaultPath }: { status: Status | null; vaultPath: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const command = `cd "${vaultPath}" && claude "/ingest"`

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const copy = async () => {
    await navigator.clipboard.writeText(command)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const pending = status?.pending ?? 0

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800"
      >
        <BookOpen size={16} /> Wiki
        {pending > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-bold text-amber-950">{pending}</span>
        )}
      </button>

      {open && (
        <div className="animate-pop-in absolute top-full right-0 z-40 mt-2 w-96 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-semibold">Tu wiki de aprendizajes</h3>
            <span className="text-xs text-stone-400">{status?.wikiPages ?? 0} páginas</span>
          </div>

          {pending > 0 ? (
            <>
              <p className="mb-2 text-sm text-stone-500">
                Tenés <b className="text-amber-600">{pending}</b> {pending === 1 ? 'aprendizaje' : 'aprendizajes'} esperando entrar al wiki:
              </p>
              <ul className="mb-3 max-h-40 space-y-1 overflow-y-auto">
                {status!.pendingNotes.map((n) => (
                  <li key={n.file} className="rounded-lg bg-stone-50 px-2.5 py-1.5 text-xs dark:bg-stone-800">
                    <span className="text-stone-400">{n.date}</span> · {n.preview}
                  </li>
                ))}
              </ul>
              <p className="mb-1.5 text-xs text-stone-500">Pegá esto en una terminal y Claude los organiza:</p>
              <button
                onClick={copy}
                className="flex w-full items-center gap-2 rounded-xl bg-stone-900 px-3 py-2.5 text-left font-mono text-xs text-stone-100 hover:bg-stone-800 dark:bg-black"
              >
                <span className="flex-1 truncate">{command}</span>
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
            </>
          ) : (
            <p className="text-sm text-stone-500">Todo al día ✨ No hay aprendizajes pendientes de ingerir.</p>
          )}

          {!!status?.recentLog.length && (
            <div className="mt-4 border-t border-stone-100 pt-3 dark:border-stone-800">
              <h4 className="mb-1.5 text-xs font-semibold tracking-wide text-stone-400 uppercase">Actividad reciente</h4>
              <ul className="space-y-1 text-xs text-stone-600 dark:text-stone-300">
                {status.recentLog.map((l, i) => (
                  <li key={i} className="truncate">
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-3 text-xs text-stone-400">
            Abrí <code>wiki/index.md</code> en Obsidian para explorarlo.
          </p>
        </div>
      )}
    </div>
  )
}
