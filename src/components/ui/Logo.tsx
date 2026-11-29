import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-ink shadow-[0_6px_16px_-6px_rgba(16,18,28,0.5)] dark:bg-white">
        <svg viewBox="0 0 36 36" className="size-9" aria-hidden="true">
          <defs>
            <linearGradient id="docuflow-logo" x1="6" y1="4" x2="30" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8b83ff" />
              <stop offset="0.55" stopColor="#6c5ce7" />
              <stop offset="1" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <path
            d="M12.3 6.2h7.2l5.2 5.2v11.9a3.4 3.4 0 0 1-3.4 3.4h-9a3.4 3.4 0 0 1-3.4-3.4V9.6a3.4 3.4 0 0 1 3.4-3.4Z"
            fill="url(#docuflow-logo)"
            opacity="0.98"
          />
          <path
            d="M19.5 6.2v4.2a1 1 0 0 0 1 1h4.2"
            fill="none"
            stroke="white"
            strokeOpacity="0.75"
            strokeWidth="1.3"
          />
          <path
            d="M10 19.1c2.6-2.9 5.3 2.4 8.1-.1 2.8-2.5 5.2 2.2 8.1.2"
            fill="none"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="26.2" cy="26.4" r="4.6" fill="#0b0d17" stroke="white" strokeWidth="1.4" />
          <path d="m24.5 26.4 1.2 1.2 2.2-2.4" fill="none" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[19px] font-bold tracking-[-0.04em] text-ink dark:text-white">
          Docu<span className="text-brand-600 dark:text-brand-300">Flow</span>
        </span>
      )}
    </span>
  )
}

export function LogoLink({ className }: { className?: string }) {
  return (
    <Link to="/" aria-label="DocuFlow home" className={cn('rounded-xl', className)}>
      <Logo />
    </Link>
  )
}
