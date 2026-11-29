import { useTranslation } from 'react-i18next'
import { LoaderCircle, Lock } from 'lucide-react'
import { FileDrop } from '../ui/FileDrop'
import { FileList } from '../ui/FileList'
import { Alert } from '../ui/Alert'
import { formatNumber } from '../../lib/utils'

export function PdfSource({
  file,
  onFile,
  pageCount,
  loading,
  error,
  onRejected,
  maxSizeMB = 100,
  label,
}: {
  file: File | null
  onFile: (file: File | null) => void
  pageCount: number | null
  loading?: boolean
  error?: string
  onRejected?: (messages: string[]) => void
  maxSizeMB?: number
  label?: string
}) {
  const { t, i18n } = useTranslation()
  return (
    <div>
      {!file ? (
        <FileDrop
          accept=".pdf,application/pdf"
          formats="PDF"
          maxSizeLabel={`${maxSizeMB} MB`}
          maxSizeBytes={maxSizeMB * 1024 * 1024}
          onFiles={(files) => onFile(files[0])}
          onRejected={onRejected}
          title={label ?? t('toolUi.dropPdf')}
          browseLabel={t('toolUi.browsePdf')}
        />
      ) : (
        <div>
          <FileList
            items={[
              {
                id: 'pdf',
                file,
                meta: loading
                  ? t('toolUi.scanning')
                  : pageCount
                    ? t('common.pageCount', { count: formatNumber(pageCount, i18n.language) })
                    : undefined,
              },
            ]}
            onRemove={() => onFile(null)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onFile(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/60 px-2.5 py-1.5 text-[10px] font-bold text-muted transition-colors hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40 dark:hover:border-brand-400/30 dark:hover:text-white"
            >
              <Lock className="size-2.5" aria-hidden="true" />
              {t('common.chooseFile')}
            </button>
            {loading && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted dark:text-white/35">
                <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                {t('toolUi.scanning')}
              </span>
            )}
          </div>
        </div>
      )}
      {error && <Alert variant="error" className="mt-3">{error}</Alert>}
    </div>
  )
}
