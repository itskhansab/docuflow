import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { FileList } from '../../components/ui/FileList'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { docxToPdf } from '../../lib/pdf'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function WordToPdf() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  const reset = () => {
    setFile(null)
    setResult(null)
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file) return
    setResult(null)
    await process.run(async (report) => {
      const blob = await docxToPdf(file, (fraction, message) => report(fraction * 100, message))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}.pdf`,
      })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<FileText className="size-4 text-brand-500" aria-hidden="true" />}>
        {!file ? (
          <FileDrop
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            formats="DOCX"
            maxSizeLabel="30 MB"
            maxSizeBytes={30 * 1024 * 1024}
            onFiles={(files) => {
              setFile(files[0])
              setResult(null)
              process.reset()
            }}
            onRejected={setRejected}
            title={t('toolUi.dropDocx')}
            browseLabel={t('toolUi.browseDocx')}
          />
        ) : (
          <FileList items={[{ id: 'docx', file }]} onRemove={() => setFile(null)} />
        )}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {file && (
        <div className="mt-5">
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="text-[11px] leading-relaxed text-muted dark:text-white/40">{t('toolUi.docxNote')}</p>
          </div>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.building')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="mt-4" />
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">DOCX → PDF · rendered in this tab</p>
              <Button variant="accent" size="lg" icon={<Sparkles className="size-4" />} onClick={() => void run()} loading={process.status === 'working'}>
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
