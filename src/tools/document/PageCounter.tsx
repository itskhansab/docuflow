import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExternalLink, FileText, Hash, Lock, ShieldCheck } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Alert } from '../../components/ui/Alert'
import { Stat } from '../../components/ui/Field'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { loadPdfJs, renderPdfPageToCanvas } from '../../lib/pdf'
import { formatBytes, formatNumber } from '../../lib/utils'

export default function PageCounter() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null)
  const [thumbnailError, setThumbnailError] = useState('')
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error } = usePdfDocument(file)

  useEffect(() => {
    if (!file || !pageCount) {
      setThumbnail(null)
      setPageSize(null)
      setThumbnailError('')
      return
    }
    let cancelled = false
    const render = async () => {
      try {
        const buffer = await file.arrayBuffer()
        const document = await loadPdfJs(buffer)
        try {
          const page = await document.getPage(1)
          const viewport = page.getViewport({ scale: 1 })
          if (!cancelled) setPageSize({ width: viewport.width, height: viewport.height })
          page.cleanup()
          const canvas = await renderPdfPageToCanvas(document, 1, 0.55)
          if (!cancelled) setThumbnail(canvas.toDataURL('image/jpeg', 0.82))
          canvas.width = 0
          canvas.height = 0
        } finally {
          await document.destroy()
        }
      } catch (caught) {
        if (!cancelled) setThumbnailError(caught instanceof Error ? caught.message : t('common.invalidFile'))
      }
    }
    void render()
    return () => {
      cancelled = true
    }
  }, [file, pageCount, t])

  const openPdf = () => {
    if (!file) return
    const url = URL.createObjectURL(file)
    window.open(url, '_blank', 'noopener,noreferrer')
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  }

  const reset = () => {
    setFile(null)
    setRejected([])
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<Hash className="size-4 text-brand-500" aria-hidden="true" />}>
          <PdfSource
            file={file}
            onFile={(next) => {
              setFile(next)
              setRejected([])
            }}
            pageCount={pageCount}
            loading={loading}
            error={error || undefined}
            onRejected={setRejected}
          />
          {encrypted && <Alert variant="warning" className="mt-3">{t('toolUi.encryptedPdf')} {t('toolUi.unlockNote')}</Alert>}
          {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}

          {file && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('toolUi.documentSummary')}</p>
                <p className="mt-2 truncate text-sm font-bold text-ink dark:text-white" title={file.name}>{file.name}</p>
                <dl className="mt-3 space-y-2 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted dark:text-white/40">{t('common.size')}</dt>
                    <dd className="font-bold text-ink dark:text-white">{formatBytes(file.size)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted dark:text-white/40">{t('toolUi.pagesInFile')}</dt>
                    <dd className="font-bold text-ink dark:text-white">{pageCount ? formatNumber(pageCount, i18n.language) : '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted dark:text-white/40">Encryption</dt>
                    <dd className="inline-flex items-center gap-1 font-bold text-ink dark:text-white">
                      {encrypted ? <Lock className="size-3 text-amber-500" /> : <ShieldCheck className="size-3 text-emerald-500" />}
                      {encrypted ? 'Protected' : 'None'}
                    </dd>
                  </div>
                  {pageSize && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted dark:text-white/40">Page 1 size</dt>
                      <dd className="font-mono text-[10px] font-bold text-ink dark:text-white">
                        {Math.round(pageSize.width)} × {Math.round(pageSize.height)} pt
                      </dd>
                    </div>
                  )}
                </dl>
                <button type="button" onClick={openPdf} className="btn btn-secondary btn-sm mt-4 w-full">
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {t('toolUi.openPdf')}
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-line bg-canvas/60 p-3 dark:border-white/10 dark:bg-white/[0.02]">
                <p className="mb-2 text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('common.preview')}</p>
                <div className="grid min-h-44 place-items-center overflow-hidden rounded-xl bg-white/70 p-2 dark:bg-white/[0.03]">
                  {thumbnail ? (
                    <img src={thumbnail} alt={t('toolUi.pageNumber', { number: 1 })} className="max-h-52 rounded-md shadow-soft" />
                  ) : thumbnailError ? (
                    <p className="px-3 text-center text-[11px] text-muted dark:text-white/35">{thumbnailError}</p>
                  ) : (
                    <span className="size-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                  )}
                </div>
              </div>
            </div>
          )}
          {file && (
            <div className="mt-3 flex justify-end">
              <button type="button" onClick={reset} className="text-[11px] font-bold text-muted hover:text-ink dark:hover:text-white">
                {t('common.reset')}
              </button>
            </div>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div className="space-y-3">
          <Stat label={t('toolUi.pagesInFile')} value={pageCount ? formatNumber(pageCount, i18n.language) : '—'} className="bg-brand-50/60 dark:bg-brand-500/[0.06]" />
          <Stat label={t('common.size')} value={file ? formatBytes(file.size) : '—'} />
          <div className="rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
            <p className="mb-1 flex items-center gap-1.5 font-bold text-ink dark:text-white">
              <FileText className="size-3.5 text-brand-500" aria-hidden="true" />
              {t('toolUi.documentSummary')}
            </p>
            <p>Page count is read from the PDF structure directly, so it is instant even for very large documents. Nothing is uploaded.</p>
          </div>
        </div>
      </div>
    </Workbench>
  )
}
