import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Download, FileCheck2, RotateCcw } from 'lucide-react'
import JSZip from 'jszip'
import { cn, downloadBlob, formatBytes } from '../../lib/utils'
import { Button } from './Button'

export type ResultFile = {
  blob: Blob
  filename: string
}

export function ResultCard({
  result,
  originalSize,
  onReset,
  children,
  className,
  preview = false,
}: {
  result: ResultFile
  originalSize?: number
  onReset?: () => void
  children?: React.ReactNode
  className?: string
  preview?: boolean
}) {
  const { t } = useTranslation()
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!preview) return
    const objectUrl = URL.createObjectURL(result.blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [result.blob, preview])

  const savings =
    originalSize && originalSize > 0
      ? Math.round(((originalSize - result.blob.size) / originalSize) * 100)
      : null

  return (
    <div
      className={cn(
        'animate-fade-up overflow-hidden rounded-3xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-500 text-white shadow-[0_8px_20px_-8px_rgba(16,185,129,0.7)]">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-700 uppercase dark:text-emerald-300">
            {t('toolUi.downloadReady')}
          </p>
          <p className="mt-0.5 truncate font-display text-base font-bold text-ink dark:text-white" title={result.filename}>
            {result.filename}
          </p>
          <p className="mt-0.5 text-xs font-medium text-muted dark:text-white/50">
            {formatBytes(result.blob.size)}
            {savings !== null && savings > 0 && (
              <span className="ms-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {t('common.saved', { percent: savings })}
              </span>
            )}
          </p>
        </div>
        <div className="flex w-full shrink-0 gap-2 sm:w-auto">
          {onReset && (
            <Button variant="secondary" size="md" icon={<RotateCcw className="size-4" />} onClick={onReset}>
              {t('common.reset')}
            </Button>
          )}
          <Button
            variant="accent"
            size="md"
            icon={<Download className="size-4" />}
            onClick={() => downloadBlob(result.blob, result.filename)}
            className="flex-1 sm:flex-none"
          >
            {t('common.download')}
          </Button>
        </div>
      </div>
      {preview && url && result.blob.type.startsWith('image/') && (
        <div className="border-t border-emerald-200/60 p-5 dark:border-emerald-500/15">
          <img src={url} alt={result.filename} className="mx-auto max-h-80 rounded-xl object-contain" />
        </div>
      )}
      {children}
    </div>
  )
}

export function MultiResultCard({
  results,
  zipName,
  originalSize,
  onReset,
  preview = false,
  className,
}: {
  results: ResultFile[]
  zipName: string
  originalSize?: number
  onReset?: () => void
  preview?: boolean
  className?: string
}) {
  const { t } = useTranslation()
  const [zipping, setZipping] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const totalSize = results.reduce((sum, result) => sum + result.blob.size, 0)

  useEffect(() => {
    if (!preview || results.length !== 1) return
    const url = URL.createObjectURL(results[0].blob)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [preview, results])

  const downloadAll = async () => {
    setZipping(true)
    try {
      const zip = new JSZip()
      results.forEach((result) => zip.file(result.filename, result.blob))
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
      downloadBlob(blob, zipName)
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className={cn('animate-fade-up overflow-hidden rounded-3xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]', className)}>
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-500 text-white shadow-[0_8px_20px_-8px_rgba(16,185,129,0.7)]">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-700 uppercase dark:text-emerald-300">
            {t('common.done')}
          </p>
          <p className="mt-0.5 font-display text-base font-bold text-ink dark:text-white">
            {t('toolUi.downloadReadyMultiple', { count: results.length })}
          </p>
          <p className="mt-0.5 text-xs font-medium text-muted dark:text-white/50">
            {formatBytes(totalSize)}
            {originalSize ? ` · ${t('common.originalSize')} ${formatBytes(originalSize)}` : ''}
          </p>
        </div>
        <div className="flex w-full shrink-0 gap-2 sm:w-auto">
          {onReset && (
            <Button variant="secondary" size="md" icon={<RotateCcw className="size-4" />} onClick={onReset}>
              {t('common.reset')}
            </Button>
          )}
          <Button
            variant="accent"
            size="md"
            icon={<Download className="size-4" />}
            loading={zipping}
            onClick={downloadAll}
            className="flex-1 sm:flex-none"
          >
            {t('toolUi.downloadZip')}
          </Button>
        </div>
      </div>
      <div className="border-t border-emerald-200/60 p-4 dark:border-emerald-500/15">
        {previewUrl && (
          <img src={previewUrl} alt={results[0].filename} className="mx-auto mb-4 max-h-72 rounded-xl object-contain" />
        )}
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {results.slice(0, 8).map((result) => (
            <li
              key={result.filename}
              className="flex items-center gap-2 rounded-xl bg-white/60 px-3 py-2 text-xs dark:bg-white/[0.04]"
            >
              <FileCheck2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-semibold text-ink dark:text-white/80">{result.filename}</span>
              <span className="shrink-0 text-[10px] text-muted dark:text-white/40">{formatBytes(result.blob.size)}</span>
            </li>
          ))}
          {results.length > 8 && (
            <li className="px-3 py-2 text-xs font-semibold text-muted">+{results.length - 8} more</li>
          )}
        </ul>
      </div>
    </div>
  )
}
