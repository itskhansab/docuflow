import type { ReactNode } from 'react'
import { Lock, Settings2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'

export function Workbench({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('tool-panel p-4 sm:p-6 lg:p-7', className)}>{children}</div>
}

export function WorkbenchSection({
  title,
  description,
  icon,
  children,
  className,
  action,
}: {
  title?: string
  description?: string
  icon?: ReactNode
  children: ReactNode
  className?: string
  action?: ReactNode
}) {
  return (
    <section className={cn('min-w-0', className)}>
      {(title || description || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && (
              <h3 className="flex items-center gap-2 font-display text-[15px] font-bold tracking-tight text-ink dark:text-white">
                {icon}
                {title}
              </h3>
            )}
            {description && <p className="mt-1 text-xs leading-relaxed text-muted dark:text-white/40">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function SettingsCard({
  children,
  title,
  description,
}: {
  children: ReactNode
  title?: string
  description?: string
}) {
  const { t } = useTranslation()
  return (
    <div className="rounded-2xl border border-line bg-canvas/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.02]">
      <div className="mb-4 flex items-start gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-white text-brand-600 shadow-sm dark:bg-white/[0.06] dark:text-brand-300">
          <Settings2 className="size-3.5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[13px] font-bold text-ink dark:text-white">{title ?? t('common.options')}</p>
          {description && <p className="mt-0.5 text-[11px] leading-relaxed text-muted dark:text-white/40">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

export function LocalNote({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-muted dark:text-white/30">
      <Lock className="size-2.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      {children ?? t('common.localNote')}
    </p>
  )
}

export function PreviewFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'grid min-h-40 place-items-center overflow-hidden rounded-2xl border border-line bg-[linear-gradient(45deg,rgba(16,18,28,0.025)_25%,transparent_25%,transparent_75%,rgba(16,18,28,0.025)_75%),linear-gradient(45deg,rgba(16,18,28,0.025)_25%,transparent_25%,transparent_75%,rgba(16,18,28,0.025)_75%)] bg-[length:16px_16px] bg-[position:0_0,8px_8px] p-4 dark:border-white/10 dark:bg-[linear-gradient(45deg,rgba(255,255,255,0.03)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.03)_75%),linear-gradient(45deg,rgba(255,255,255,0.03)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.03)_75%)]',
        className,
      )}
    >
      {children}
    </div>
  )
}
