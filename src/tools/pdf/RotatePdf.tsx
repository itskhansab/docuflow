import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, RotateCw, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PageGrid } from '../../components/ui/PageGrid'
import { ResultCard } from '../../components/ui/ResultCard'
import { rotatePdfPages } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function RotatePdf() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [angle, setAngle] = useState(90)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

  useEffect(() => {
    if (pageCount) setSelected(new Set(Array.from({ length: pageCount }, (_, index) => index + 1)))
  }, [pageCount])

  const reset = () => {
    setFile(null)
    setSelected(new Set())
    setAngle(90)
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
      const bytes = await rotatePdfPages(buffer, [...selected], angle)
      report(95, t('common.done'))
      setResult({
        blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        filename: `${stripExtension(file.name)}-rotated.pdf`,
      })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<RotateCw className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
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
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="mb-2 text-[11px] font-bold text-ink dark:text-white/70">{t('toolUi.angle')}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {[90, 180, 270].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAngle(value)}
                    aria-pressed={angle === value}
                    className={`grid h-14 place-items-center rounded-xl border text-xs font-bold transition-all ${
                      angle === value
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-line bg-white text-muted hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50'
                    }`}
                  >
                    {value}°
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-center rounded-xl bg-white/60 py-4 dark:bg-white/[0.03]">
                <RotateCw
                  className="size-10 text-brand-500 transition-transform duration-300"
                  style={{ transform: `rotate(${angle}deg)` }}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 text-center text-[10px] text-muted dark:text-white/30">{t('toolUi.rotateNote')}</p>
            </div>
            <PageGrid pageCount={pageCount} selected={selected} onChange={setSelected} />
          </div>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.building')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="mt-4" />
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="flex items-center gap-2 text-[11px] text-muted dark:text-white/40">
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {selected.size} {t('common.pages').toLowerCase()} · {angle}°
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                disabled={!selected.size}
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
