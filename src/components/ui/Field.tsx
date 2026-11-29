import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="hint mt-1.5">{hint}</p>}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors',
          checked ? 'bg-brand-500' : 'bg-ink/15 dark:bg-white/15',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all',
            checked ? 'start-[22px]' : 'start-0.5',
          )}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-[13px] font-bold text-ink dark:text-white/80">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-muted dark:text-white/45">{hint}</span>}
      </span>
    </label>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  label: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-ink/[0.035] p-1 dark:border-white/10 dark:bg-white/[0.04]',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
            value === option.value
              ? 'bg-white text-ink shadow-sm dark:bg-white/15 dark:text-white'
              : 'text-muted hover:text-ink dark:text-white/50 dark:hover:text-white',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string
  value: ReactNode
  hint?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-white/60 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.03]',
        className,
      )}
    >
      <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/40">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tracking-tight text-ink dark:text-white">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted dark:text-white/40">{hint}</p>}
    </div>
  )
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          // Fallback for browsers without clipboard permissions.
          const area = document.createElement('textarea')
          area.value = text
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          document.execCommand('copy')
          area.remove()
        }
      }}
      className="btn btn-secondary btn-sm"
    >
      {label ?? t('common.copy')}
    </button>
  )
}
