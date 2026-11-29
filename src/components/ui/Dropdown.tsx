import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type DropdownProps = {
  trigger: ReactNode
  children: ReactNode | ((close: () => void) => ReactNode)
  align?: 'start' | 'end'
  className?: string
  panelClassName?: string
  label: string
}

export function Dropdown({
  trigger,
  children,
  align = 'end',
  className,
  panelClassName,
  label,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <div
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="contents"
      >
        {trigger}
      </div>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute top-[calc(100%+8px)] z-50 min-w-48 animate-fade-in rounded-2xl border border-line bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-[#151827]',
            align === 'end' ? 'end-0' : 'start-0',
            panelClassName,
          )}
        >
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  )
}

export function DropdownItem({
  children,
  onClick,
  active,
  icon,
  className,
}: {
  children: ReactNode
  onClick?: () => void
  active?: boolean
  icon?: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-start text-[13px] font-semibold text-ink-soft transition-colors hover:bg-ink/[0.05] hover:text-ink dark:text-white/70 dark:hover:bg-white/[0.07] dark:hover:text-white',
        active && 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
        className,
      )}
    >
      {icon}
      <span className="flex-1">{children}</span>
      {active && <span className="size-1.5 rounded-full bg-brand-500" aria-hidden="true" />}
    </button>
  )
}
