import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Split, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { splitPdf } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { parseRangeGroups, stripExtension } from '../../lib/utils'

export default function SplitPdf() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<'pages' | 'ranges'>('pages')
  const [ranges, setRanges] = useState('')
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

  useEffect(() => {
    if (pageCount && !ranges) {
      const first = Math.max(1, Math.ceil(pageCount / 2))
      setRanges(`1-${first}, ${first + 1}-${pageCount}`)
    }
  }, [pageCount, ranges])

  const reset = () => {
    setFile(null)
    setRanges('')
    setResult(null)
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file || !pageCount) return
    setResult(null)
    await process.run(async (report) => {
      const buffer = await file.arrayBuffer()
      let groups: number[][]
      if (mode === 'pages') {
        groups = Array.from({ length: pageCount }, (_, index) => [index + 1])
      } else {
        groups = parseRangeGroups(ranges, pageCount)
      }
      report(10, t('toolUi.building'))
      const blob = await splitPdf(buffer, groups, stripExtension(file.name), (fraction) =>
        report(10 + fraction * 85, t('toolUi.building')),
      )
      setResult({ blob, filename: `${stripExtension(file.name)}-split.zip` })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<Split className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
            setResult(null)
            setRanges('')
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
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.02]">
            <Field label={t('toolUi.splitMode')}>
              <Segmented
                value={mode}
                onChange={setMode}
                label={t('toolUi.splitMode')}
                options={[
                  { value: 'pages', label: t('toolUi.everyPage') },
                  { value: 'ranges', label: t('toolUi.customRanges') },
                ]}
              />
            </Field>
            {mode === 'ranges' && (
              <Field label={t('common.pageRangeHint')} className="mt-4" hint="Example: 1-3, 4-6, 7">
                <input
                  value={ranges}
                  onChange={(event) => setRanges(event.target.value)}
                  className="input font-mono text-xs"
                  placeholder={t('toolUi.rangePlaceholder')}
                  aria-label={t('common.pageRangeHint')}
                />
              </Field>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-muted dark:text-white/35">
              {mode === 'pages' ? t('toolUi.splitEachPageNote') : t('toolUi.rangesNote')}
            </p>
          </div>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.zipping')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="mt-4" />
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">
                {mode === 'pages' ? `${pageCount} PDF files` : 'Custom PDF files'} in one ZIP.
              </p>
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
