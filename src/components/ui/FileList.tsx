import { ArrowDown, ArrowUp, File as FileIcon, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn, formatBytes } from '../../lib/utils'

export type FileListItem = {
  id: string
  file: File
  meta?: string
}

export function FileList({
  items,
  onRemove,
  onMove,
  className,
}: {
  items: FileListItem[]
  onRemove: (id: string) => void
  onMove?: (id: string, direction: -1 | 1) => void
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <ul className={cn('space-y-2', className)}>
      {items.map((item, index) => (
        <li
          key={item.id}
          className="flex items-center gap-3 rounded-2xl border border-line bg-white/80 p-3 transition-colors hover:border-brand-200 dark:border-white/10 dark:bg-white/[0.035] dark:hover:border-brand-400/30"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <FileIcon className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold text-ink dark:text-white" title={item.file.name}>
              {item.file.name}
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-muted dark:text-white/40">
              {formatBytes(item.file.size)}
              {item.meta ? ` · ${item.meta}` : ''}
            </span>
          </span>
          {onMove && (
            <span className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onMove(item.id, -1)}
                disabled={index === 0}
                className="grid size-7 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label={`${t('toolUi.moveUp')}: ${item.file.name}`}
              >
                <ArrowUp className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMove(item.id, 1)}
                disabled={index === items.length - 1}
                className="grid size-7 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label={`${t('toolUi.moveDown')}: ${item.file.name}`}
              >
                <ArrowDown className="size-3.5" />
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
            aria-label={t('toolUi.removeFile', { name: item.file.name })}
          >
            <X className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  )
}
