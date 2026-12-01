import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Priority } from '../types.ts'

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-stone-900/30 p-4 pt-[10vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`animate-pop-in w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger' }) {
  const styles = {
    primary: 'bg-accent-600 text-white hover:bg-accent-500 shadow-sm disabled:opacity-50',
    soft: 'bg-accent-50 text-accent-600 hover:bg-accent-100 dark:bg-accent-900/40 dark:text-accent-200 dark:hover:bg-accent-900/60',
    ghost: 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800',
    danger: 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40',
  }[variant]
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${styles} ${className}`}
    />
  )
}

export const inputCls =
  'w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none transition placeholder:text-stone-400 focus:border-accent-400 focus:bg-white focus:ring-4 focus:ring-accent-100 dark:border-stone-700 dark:bg-stone-800 dark:focus:bg-stone-800 dark:focus:ring-accent-900/50'

export const priorityStyle: Record<Priority, { dot: string; label: string }> = {
  alta: { dot: 'bg-rose-400', label: 'Alta' },
  media: { dot: 'bg-amber-400', label: 'Media' },
  baja: { dot: 'bg-emerald-400', label: 'Baja' },
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <div className="animate-pop-in rounded-2xl bg-stone-900 px-5 py-3 text-sm font-medium text-white shadow-xl dark:bg-stone-100 dark:text-stone-900">
        {message}
      </div>
    </div>
  )
}
