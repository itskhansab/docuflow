import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'

export function ProgressBar({
  value,
  label,
  className,
  indeterminate = false,
}: {
  value?: number
  label?: string
  className?: string
  indeterminate?: boolean
}) {
  const percent = Math.round(Math.min(100, Math.max(0, value ?? 0)))
  return (
    <div className={cn('w-full', className)} aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="flex min-w-0 items-center gap-2 font-semibold text-ink-soft dark:text-white/70">
          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-brand-500" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
        {!indeterminate && <span className="font-mono text-[11px] font-bold text-muted">{percent}%</span>}
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : percent}
        aria-label={label}
      >
        <div
          className={cn('progress-fill', indeterminate && 'w-1/2 animate-pulse')}
          style={indeterminate ? undefined : { width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
