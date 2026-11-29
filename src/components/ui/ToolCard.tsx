import { ArrowUpRight, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getCategory, type Tool } from '../../data/tools'
import { cn } from '../../lib/utils'

export function ToolCard({ tool, compact = false, className }: { tool: Tool; compact?: boolean; className?: string }) {
  const { t } = useTranslation()
  const category = getCategory(tool.categories[0])
  const Icon = tool.icon

  return (
    <Link
      to={`/tools/${tool.slug}`}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white/80 p-5 shadow-soft backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300/60 hover:shadow-lift dark:border-white/[0.08] dark:bg-[#111420]/80 dark:hover:border-brand-400/30',
        compact && 'p-4',
        className,
      )}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `linear-gradient(90deg, transparent, ${category.tint}, transparent)` }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <span
          className="grid size-11 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-105"
          style={{ background: category.tintSoft, color: category.tint, boxShadow: `inset 0 0 0 1px ${category.ring}` }}
        >
          <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="grid size-8 place-items-center rounded-full border border-line text-muted opacity-0 transition-all duration-300 group-hover:border-brand-200 group-hover:bg-brand-50 group-hover:text-brand-600 group-hover:opacity-100 dark:border-white/10 dark:group-hover:border-brand-400/30 dark:group-hover:bg-brand-500/10 dark:group-hover:text-brand-300">
          <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
        </span>
      </div>
      <div className={cn('mt-4', compact && 'mt-3')}>
        <h3 className={cn('font-display text-[15px] font-bold tracking-[-0.01em] text-ink dark:text-white', compact && 'text-sm')}>
          {t(tool.nameKey)}
        </h3>
        <p
          className={cn(
            'mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted dark:text-white/45',
            compact && 'text-[11.5px]',
          )}
        >
          {t(tool.descKey)}
        </p>
      </div>
      <div className="mt-4 flex items-center gap-2 pt-0.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-muted uppercase dark:text-white/35">
          <Lock className="size-2.5" aria-hidden="true" />
          {t('common.localBadge')}
        </span>
        <span className="size-1 rounded-full bg-current text-muted/30" aria-hidden="true" />
        <span className="text-[10px] font-bold tracking-wide text-muted uppercase dark:text-white/35">
          {t(category.nameKey)}
        </span>
      </div>
    </Link>
  )
}
