import { useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FileUp, Lock, UploadCloud } from 'lucide-react'
import { cn, formatBytes, getExtension } from '../../lib/utils'

type FileDropProps = {
  accept: string
  multiple?: boolean
  maxSizeBytes?: number
  formats: string
  maxSizeLabel: string
  onFiles: (files: File[]) => void
  onRejected?: (messages: string[]) => void
  title?: string
  hint?: string
  compact?: boolean
  disabled?: boolean
  browseLabel?: string
}

function matchesAccept(file: File, accept: string) {
  if (!accept || accept === '*/*' || accept === '*') return true
  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
  if (!tokens.length) return true
  const extension = `.${getExtension(file.name)}`
  const type = file.type.toLowerCase()
  return tokens.some((token) => {
    if (token.startsWith('.')) return extension === token
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1))
    return type === token
  })
}

export function FileDrop({
  accept,
  multiple = false,
  maxSizeBytes,
  formats,
  maxSizeLabel,
  onFiles,
  onRejected,
  title,
  hint,
  compact = false,
  disabled = false,
  browseLabel,
}: FileDropProps) {
  const { t } = useTranslation()
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)

  const handleFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming)
    const messages: string[] = []
    const valid: File[] = []
    for (const file of list) {
      if (!matchesAccept(file, accept)) {
        messages.push(`${file.name}: ${t('common.unsupported')}`)
        continue
      }
      if (maxSizeBytes && file.size > maxSizeBytes) {
        messages.push(`${file.name}: ${t('common.fileTooLarge', { size: maxSizeLabel })}`)
        continue
      }
      valid.push(file)
    }
    const selected = multiple ? valid : valid.slice(0, 1)
    if (selected.length) onFiles(selected)
    if (messages.length) onRejected?.(messages)
  }

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    if (disabled) return
    if (event.dataTransfer.files?.length) handleFiles(event.dataTransfer.files)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      inputRef.current?.click()
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          if (event.target.files?.length) handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onKeyDown={onKeyDown}
        onDragEnter={(event) => {
          event.preventDefault()
          dragDepth.current += 1
          setDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault()
          dragDepth.current -= 1
          if (dragDepth.current <= 0) setDragging(false)
        }}
        onDrop={onDrop}
        aria-label={`${title ?? t('common.dragDrop')}. ${browseLabel ?? t('common.browse')}`}
        className={cn(
          'dropzone group w-full',
          dragging && 'dropzone-active',
          compact && 'py-8',
          disabled && 'pointer-events-none opacity-50',
        )}
      >
        <span
          className={cn(
            'relative mb-4 grid place-items-center rounded-2xl border border-line bg-white text-brand-600 shadow-soft transition-transform duration-300 group-hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/[0.06] dark:text-brand-300',
            compact ? 'size-11' : 'size-14',
          )}
        >
          {dragging ? (
            <FileUp className={compact ? 'size-5' : 'size-6'} aria-hidden="true" />
          ) : (
            <UploadCloud className={compact ? 'size-5' : 'size-6'} aria-hidden="true" />
          )}
          <span className="absolute -end-1 -bottom-1 grid size-5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-[#111420]">
            <Lock className="size-2.5" aria-hidden="true" />
          </span>
        </span>
        <span className={cn('font-display font-bold tracking-tight text-ink dark:text-white', compact ? 'text-base' : 'text-lg')}>
          {dragging ? t('common.dragActive') : (title ?? (multiple ? t('common.dragDropMulti') : t('common.dragDrop')))}
        </span>
        <span className="mt-1 text-[13px] font-medium text-muted dark:text-white/45">
          {hint ?? t('common.orBrowse')}
        </span>
        <span className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-xs font-bold text-ink shadow-sm transition-colors group-hover:border-brand-300 dark:border-white/10 dark:bg-white/[0.06] dark:text-white">
          {browseLabel ?? t('common.browse')}
        </span>
        <span className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold text-muted dark:text-white/35">
          <span>
            {t('common.supported')}: {formats}
          </span>
          <span className="hidden size-1 rounded-full bg-current opacity-30 sm:block" aria-hidden="true" />
          <span>
            {multiple ? t('common.maxSizeEach') : t('common.maxSize')}: {maxSizeLabel}
          </span>
        </span>
        <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
          <Lock className="size-2.5" aria-hidden="true" /> {t('common.toolPrivacyShort')}
        </span>
      </button>
      {maxSizeBytes && <p className="sr-only">Maximum file size {formatBytes(maxSizeBytes)}</p>}
    </>
  )
}
