import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

type AlertProps = {
  variant?: 'error' | 'success' | 'info' | 'warning'
  title?: string
  children: ReactNode
  onClose?: () => void
  className?: string
}

const styles = {
  error:
    'border-red-200/80 bg-red-50/90 text-red-800 dark:border-red-500/20 dark:bg-red-500/[0.08] dark:text-red-200',
  success:
    'border-emerald-200/80 bg-emerald-50/90 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/[0.08] dark:text-emerald-200',
  info: 'border-brand-200/80 bg-brand-50/90 text-brand-800 dark:border-brand-400/20 dark:bg-brand-500/[0.08] dark:text-brand-200',
  warning:
    'border-amber-200/80 bg-amber-50/90 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/[0.08] dark:text-amber-200',
}

const icons = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
}

export function Alert({ variant = 'info', title, children, onClose, className }: AlertProps) {
  const Icon = icons[variant]
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-2xl border p-4 text-sm', styles[variant], className)}
    >
      <Icon className="mt-0.5 size-[18px] shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 leading-relaxed">
        {title && <p className="mb-0.5 font-bold">{title}</p>}
        <div className="opacity-90">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 opacity-60 transition-opacity hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
