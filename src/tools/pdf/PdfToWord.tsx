import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileType2, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { extractPdfText, loadPdfJs, pdfPagesToDocx } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function PdfToWord() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [extracted, setExtracted] = useState('')
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

  const reset = () => {
    setFile(null)
    setResult(null)
    setExtracted('')
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file) return
    setResult(null)
    setExtracted('')
    await process.run(async (report) => {
      const buffer = await file.arrayBuffer()
      report(8, t('toolUi.scanning'))
      const document = await loadPdfJs(buffer)
      const pages = await extractPdfText(document, (fraction) => report(8 + fraction * 65, t('toolUi.extracting')))
      const totalText = pages.map((page) => page.text).join('').trim()
      await document.destroy()
      if (!totalText) {
        throw new Error(t('toolUi.noTextFound'))
      }
      report(80, t('toolUi.building'))
      const blob = await pdfPagesToDocx(pages, file.name)
      setExtracted(totalText.slice(0, 700))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}.docx`,
      })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<FileType2 className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
            setResult(null)
            setExtracted('')
            process.reset()
          }}
          pageCount={pageCount}
          loading={loading}
          error={readError || undefined}
          onRejected={setRejected}
          maxSizeMB={50}
        />
        {encrypted && <Alert variant="warning" className="mt-3">{t('toolUi.encryptedPdf')} Use Unlock PDF first.</Alert>}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {file && (
        <div className="mt-5">
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="text-[11px] leading-relaxed text-muted dark:text-white/40">{t('toolUi.pdfToWordNote')}</p>
          </div>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.extracting')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="mt-4">
              {extracted && (
                <div className="border-t border-emerald-200/60 p-5 dark:border-emerald-500/15">
                  <p className="mb-2 text-[10px] font-bold tracking-[0.14em] text-emerald-700 uppercase dark:text-emerald-300">
                    {t('toolUi.extractedText')}
                  </p>
                  <p className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white/70 p-3 font-mono text-[11px] leading-relaxed text-ink-soft dark:bg-white/[0.04] dark:text-white/60">
                    {extracted}
                    {extracted.length >= 700 ? '…' : ''}
                  </p>
                </div>
              )}
            </ResultCard>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">Editable .docx · text is extracted page by page.</p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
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
