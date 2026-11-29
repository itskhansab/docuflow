import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Scissors, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PageGrid } from '../../components/ui/PageGrid'
import { ResultCard } from '../../components/ui/ResultCard'
import { deletePdfPages } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function DeletePdfPages() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

  const reset = () => {
    setFile(null)
    setSelected(new Set())
    setResult(null)
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file || !pageCount || !selected.size) return
    setResult(null)
    await process.run(async (report) => {
      const buffer = await file.arrayBuffer()
      report(20, t('toolUi.building'))
      const bytes = await deletePdfPages(buffer, [...selected])
      report(95, t('common.done'))
      setResult({
        blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        filename: `${stripExtension(file.name)}-edited.pdf`,
      })
    })
  }

  const allSelected = pageCount !== null && selected.size === pageCount

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<Scissors className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
            setSelected(new Set())
            setResult(null)
            process.reset()
          }}
          pageCount={pageCount}
          loading={loading}
          error={readError || undefined}
          onRejected={setRejected}
        />
        {encrypted && <Alert variant="warning" className="mt-3">{t('toolUi.encryptedPdf')} Use Unlock PDF first.</Alert>}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {file && pageCount && (
        <div className="mt-5">
          <PageGrid pageCount={pageCount} selected={selected} onChange={setSelected} />
          {allSelected && (
            <Alert variant="warning" className="mt-3">
              You can’t delete every page. Keep at least one page in the document.
            </Alert>
          )}

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.building')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="mt-4" />
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">{t('toolUi.deleteNote')}</p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                disabled={!selected.size || allSelected}
                loading={process.status === 'working'}
              >
                {t('common.process')}
              </Button>
            </div>
          )}
          <LocalNote />
        </div>
      )}
    </Workbench>
  )
}
